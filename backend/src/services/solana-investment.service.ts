import {inject, BindingScope, injectable} from '@loopback/core';
import {repository} from '@loopback/repository';
import {SolanaInvestment} from '../models';
import {INVESTMENT_STATES, InvestmentState} from '../models/solana-investment.model';
import {SolanaCampaignRepository, SolanaInvestmentRepository} from '../repositories';
import {SolanaPdaService} from './solana-pda.service';
import {SolanaPermissionService, SOLANA_OPERATIONS} from './solana-permission.service';
import {SolanaTxService} from './solana-tx.service';
import {SolanaAnchorClientService} from '../solana/anchor-client.service';
import {Transaction, PublicKey} from '@solana/web3.js';
// Re-export state types for controller consumption
export {INVESTMENT_STATES, InvestmentState};

export type CreateInvestmentInput = {
  campaignId: string;
  investor: string;
  amount: number;
  tokenMint: string;
  /** When provided, the on-chain transaction has already been signed and submitted
   *  by the investor's wallet (e.g., via Phantom). The backend will record the
   *  investment with this signature and skip on-chain execution. */
  txSignature?: string;
  metadata?: object;
};

export type ConfirmInvestmentInput = {
  txSignature: string;
  metadata?: object;
};

export type ClaimReturnInput = {
  txSignature?: string;
  metadata?: object;
};

@injectable({scope: BindingScope.TRANSIENT})
export class SolanaInvestmentService {
  constructor(
    @repository(SolanaInvestmentRepository)
    private solanaInvestmentRepository: SolanaInvestmentRepository,
    @repository(SolanaCampaignRepository)
    private solanaCampaignRepository: SolanaCampaignRepository,
    @inject('services.SolanaPdaService')
    private solanaPdaService: SolanaPdaService,
    @inject('services.SolanaPermissionService')
    private solanaPermissionService: SolanaPermissionService,
    @inject('services.SolanaTxService')
    private solanaTxService: SolanaTxService,
    @inject('services.SolanaAnchorClientService', {optional: true})
    private anchorClient?: SolanaAnchorClientService,
  ) {}

  /**
   * Record an investment in an active campaign.
   * The campaign must exist and be in 'active' state (with collateral confirmed).
   */
  async invest(
    input: CreateInvestmentInput,
    callerRole?: string,
    triggeredBy?: string,
  ): Promise<SolanaInvestment> {
    this.validateCampaignId(input.campaignId);
    this.validateInvestor(input.investor);
    this.validateAmount(input.amount);
    this.validateTokenMint(input.tokenMint);

    // Check platform is active
    await this.solanaPermissionService.assertPlatformActive();

    // Validate that the referenced SolanaCampaign exists and is active
    const campaign = await this.solanaCampaignRepository.findOne({
      where: {campaignId: input.campaignId},
    });

    if (!campaign) {
      throw new Error(
        `Solana campaign "${input.campaignId}" not found. Create the campaign first.`,
      );
    }

    // Investment is only allowed when the campaign is active
    if (campaign.state !== 'active') {
      throw new Error(
        `Cannot invest in campaign "${input.campaignId}" with state "${campaign.state}". ` +
        `Investments can only be made in 'active' campaigns.`,
      );
    }

    // Derive deterministic investment ID
    const investmentId = this.solanaPdaService.deriveDeterministicId(
      'solana-investment',
      [input.campaignId, input.investor, String(input.amount), input.tokenMint],
    );

    // Check for duplicate investment
    const existing = await this.solanaInvestmentRepository.findOne({
      where: {investmentId},
    });

    if (existing) {
      throw new Error(
        `Investment "${investmentId}" already exists. A duplicate investment with the same campaign, investor, amount, and token was detected.`,
      );
    }

    // Check permission if caller role is provided
    if (callerRole) {
      this.solanaPermissionService.assertRole(
        SOLANA_OPERATIONS.CAMPAIGN_INVEST,
        callerRole,
      );
    }

    // Derive position PDA for the investor
    const positionPda = this.solanaPdaService.deriveInvestorPositionPda(
      input.campaignId,
      input.investor,
    );

    const investment = await this.solanaInvestmentRepository.create({
      investmentId,
      campaignId: input.campaignId,
      investor: input.investor.trim(),
      amount: input.amount,
      tokenMint: input.tokenMint.trim(),
      positionPda,
      status: 'pending',
      txSignature: input.txSignature ?? undefined,
      metadata: input.metadata ?? {},
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    // ── On-chain: invest via Anchor ────────────────────────────────
    // If the user already signed and submitted the tx from their wallet
    // (txSignature provided), skip on-chain execution.
    if (!input.txSignature) {
      await this.executeInvestOnChain(input, investment);
    }

    // Audit trail
    await this.solanaTxService.logStateTransition({
      entityType: 'investment',
      entityId: investmentId,
      previousState: 'none',
      newState: 'pending',
      triggeredBy: triggeredBy ?? input.investor,
      triggerRole: callerRole ?? 'system',
      metadata: {campaignId: input.campaignId, amount: input.amount},
    });

    return investment;
  }

  /**
   * Get an investment by its deterministic investmentId.
   */
  async getByInvestmentId(investmentId: string): Promise<SolanaInvestment | null> {
    if (!investmentId?.trim()) {
      throw new Error('investmentId is required');
    }

    return this.solanaInvestmentRepository.findOne({
      where: {investmentId},
    });
  }

  /**
   * Get all investments for a given campaign.
   */
  async getByCampaignId(campaignId: string): Promise<SolanaInvestment[]> {
    if (!campaignId?.trim()) {
      throw new Error('campaignId is required');
    }

    return this.solanaInvestmentRepository.find({
      where: {campaignId},
      order: ['createdAt DESC'],
    });
  }

  /**
   * Get all investments made by a specific investor wallet.
   */
  async getByInvestor(investor: string): Promise<SolanaInvestment[]> {
    if (!investor?.trim()) {
      throw new Error('investor wallet address is required');
    }

    return this.solanaInvestmentRepository.find({
      where: {investor},
      order: ['createdAt DESC'],
    });
  }

  /**
   * Get total invested amount (confirmed) for a campaign.
   */
  async getTotalInvested(campaignId: string): Promise<number> {
    if (!campaignId?.trim()) {
      throw new Error('campaignId is required');
    }

    const investments = await this.solanaInvestmentRepository.find({
      where: {campaignId, status: 'confirmed'},
    });

    return investments.reduce((sum, inv) => sum + Number(inv.amount), 0);
  }

  /**
   * List all investments.
   */
  async findAll(): Promise<SolanaInvestment[]> {
    return this.solanaInvestmentRepository.find({
      order: ['createdAt DESC'],
    });
  }

  /**
   * Confirm a pending investment after on-chain transaction confirmation.
   */
  async confirmInvestment(
    investmentId: string,
    input: ConfirmInvestmentInput,
    callerRole?: string,
    triggeredBy?: string,
  ): Promise<SolanaInvestment> {
    if (!investmentId?.trim()) {
      throw new Error('investmentId is required');
    }
    if (!input.txSignature?.trim()) {
      throw new Error('txSignature is required to confirm an investment');
    }

    // Check platform is active
    await this.solanaPermissionService.assertPlatformActive();

    const investment = await this.solanaInvestmentRepository.findOne({
      where: {investmentId},
    });

    if (!investment) {
      throw new Error(`Investment "${investmentId}" not found`);
    }

    if (investment.status !== 'pending') {
      throw new Error(
        `Cannot confirm investment "${investmentId}" with status "${investment.status}". Only 'pending' investments can be confirmed.`,
      );
    }

    // Check permission if caller role is provided
    if (callerRole) {
      this.solanaPermissionService.assertRole(
        SOLANA_OPERATIONS.STATE_TRANSITION_INVESTMENT,
        callerRole,
      );
    }

    const previousStatus = investment.status;

    await this.solanaInvestmentRepository.updateById(investment.id, {
      status: 'confirmed',
      txSignature: input.txSignature.trim(),
      metadata: {...(investment.metadata as object ?? {}), ...(input.metadata ?? {})},
      updatedAt: new Date(),
    });

    const updated = await this.solanaInvestmentRepository.findById(investment.id);

    // Audit trail
    await this.solanaTxService.logStateTransition({
      entityType: 'investment',
      entityId: investmentId,
      previousState: previousStatus,
      newState: 'confirmed',
      triggeredBy: triggeredBy ?? 'system',
      triggerRole: callerRole ?? 'system',
      metadata: {campaignId: investment.campaignId, txSignature: input.txSignature},
    });

    return updated;
  }

  /**
   * Calculate and assign returns for all confirmed investments in a campaign.
   * Uses a simple proportional return based on the campaign's collateral ratio.
   * In a full implementation, this would use the return policy from PolicyRegistry.
   */
  async calculateReturns(
    campaignId: string,
    returnRateBps: number = 1500, // Default 15% return (in basis points)
    callerRole?: string,
    triggeredBy?: string,
  ): Promise<number> {
    if (!campaignId?.trim()) {
      throw new Error('campaignId is required');
    }
    if (returnRateBps < 0 || returnRateBps > 10000) {
      throw new Error('returnRateBps must be between 0 and 10000 (0% to 100%)');
    }

    // Check platform is active
    await this.solanaPermissionService.assertPlatformActive();

    const campaign = await this.solanaCampaignRepository.findOne({
      where: {campaignId},
    });

    if (!campaign) {
      throw new Error(`Solana campaign "${campaignId}" not found`);
    }

    // Only calculate returns for campaigns in settled/settlement_pending/success state
    if (
      !['settled', 'settlement_pending', 'success', 'partial_success'].includes(
        campaign.state,
      )
    ) {
      throw new Error(
        `Cannot calculate returns for campaign "${campaignId}" with state "${campaign.state}". ` +
        `Returns can only be calculated for 'settled', 'settlement_pending', 'success' or 'partial_success' campaigns.`,
      );
    }

    const confirmedInvestments = await this.solanaInvestmentRepository.find({
      where: {campaignId, status: 'confirmed'},
    });

    if (confirmedInvestments.length === 0) {
      throw new Error(
        `No confirmed investments found for campaign "${campaignId}" to calculate returns.`,
      );
    }

    // Check permission if caller role is provided
    if (callerRole) {
      this.solanaPermissionService.assertRole(
        SOLANA_OPERATIONS.INVESTOR_REDEEM,
        callerRole,
      );
    }

    let updatedCount = 0;
    for (const investment of confirmedInvestments) {
      const returnAmount = Math.floor((investment.amount * returnRateBps) / 10000);
      await this.solanaInvestmentRepository.updateById(investment.id, {
        returns: returnAmount,
        updatedAt: new Date(),
      });

      await this.solanaTxService.logStateTransition({
        entityType: 'investment',
        entityId: investment.investmentId,
        previousState: investment.status,
        newState: investment.status,
        triggeredBy: triggeredBy ?? 'system',
        triggerRole: callerRole ?? 'system',
        metadata: {
          campaignId,
          returnAmount,
          returnRateBps,
          action: 'calculate_returns',
        },
      });

      updatedCount++;
    }

    return updatedCount;
  }

  /**
   * Claim returns for a specific investment (when campaign is settled).
   */
  async claimReturn(
    investmentId: string,
    input: ClaimReturnInput = {},
    callerRole?: string,
    triggeredBy?: string,
  ): Promise<SolanaInvestment> {
    if (!investmentId?.trim()) {
      throw new Error('investmentId is required');
    }

    // Check platform is active
    await this.solanaPermissionService.assertPlatformActive();

    const investment = await this.solanaInvestmentRepository.findOne({
      where: {investmentId},
    });

    if (!investment) {
      throw new Error(`Investment "${investmentId}" not found`);
    }

    if (investment.status !== 'confirmed') {
      throw new Error(
        `Cannot claim return for investment "${investmentId}" with status "${investment.status}". ` +
        `Only 'confirmed' investments can claim returns.`,
      );
    }

    if (investment.returns == null || investment.returns <= 0) {
      throw new Error(
        `Investment "${investmentId}" has no calculated returns. Run calculateReturns first.`,
      );
    }

    // Check permission if caller role is provided
    if (callerRole) {
      this.solanaPermissionService.assertRole(
        SOLANA_OPERATIONS.INVESTOR_CLAIM_RETURN,
        callerRole,
      );
    }

    const previousStatus = investment.status;

    await this.solanaInvestmentRepository.updateById(investment.id, {
      status: 'claimed',
      txSignature: input.txSignature?.trim() ?? investment.txSignature,
      metadata: {...(investment.metadata as object ?? {}), ...(input.metadata ?? {})},
      updatedAt: new Date(),
    });

    const updated = await this.solanaInvestmentRepository.findById(investment.id);

    // Audit trail
    await this.solanaTxService.logStateTransition({
      entityType: 'investment',
      entityId: investmentId,
      previousState: previousStatus,
      newState: 'claimed',
      triggeredBy: triggeredBy ?? 'system',
      triggerRole: callerRole ?? 'system',
      metadata: {campaignId: investment.campaignId, returnAmount: investment.returns},
    });

    return updated;
  }

  /**
   * Refund an investment (when campaign fails or is cancelled).
   */
  async refundInvestment(
    investmentId: string,
    callerRole?: string,
    triggeredBy?: string,
  ): Promise<SolanaInvestment> {
    if (!investmentId?.trim()) {
      throw new Error('investmentId is required');
    }

    // Check platform is active
    await this.solanaPermissionService.assertPlatformActive();

    const investment = await this.solanaInvestmentRepository.findOne({
      where: {investmentId},
    });

    if (!investment) {
      throw new Error(`Investment "${investmentId}" not found`);
    }

    if (investment.status !== 'confirmed' && investment.status !== 'pending') {
      throw new Error(
        `Cannot refund investment "${investmentId}" with status "${investment.status}". ` +
        `Only 'pending' or 'confirmed' investments can be refunded.`,
      );
    }

    // Check permission if caller role is provided
    if (callerRole) {
      this.solanaPermissionService.assertRole(
        SOLANA_OPERATIONS.INVESTOR_EMERGENCY_WITHDRAW,
        callerRole,
      );
    }

    const previousStatus = investment.status;

    await this.solanaInvestmentRepository.updateById(investment.id, {
      status: 'refunded',
      updatedAt: new Date(),
    });

    const updated = await this.solanaInvestmentRepository.findById(investment.id);

    // Audit trail
    await this.solanaTxService.logStateTransition({
      entityType: 'investment',
      entityId: investmentId,
      previousState: previousStatus,
      newState: 'refunded',
      triggeredBy: triggeredBy ?? 'system',
      triggerRole: callerRole ?? 'system',
      metadata: {campaignId: investment.campaignId, amount: investment.amount, action: 'refund'},
    });

    return updated;
  }

  private validateCampaignId(campaignId: string): asserts campaignId is string {
    if (!campaignId?.trim()) {
      throw new Error('campaignId is required');
    }
  }

  private validateInvestor(investor: string): asserts investor is string {
    if (!investor?.trim()) {
      throw new Error('Investor wallet address is required');
    }
  }

  private validateAmount(amount: number): asserts amount is number {
    if (amount == null || amount <= 0) {
      throw new Error('Investment amount must be a positive number');
    }
    if (!Number.isInteger(amount)) {
      throw new Error('Investment amount must be an integer (use smallest token units)');
    }
  }

  private validateTokenMint(mint: string): asserts mint is string {
    if (!mint?.trim()) {
      throw new Error('Token mint address is required');
    }
  }

  // ─── On-chain helpers ────────────────────────────────────────────

  /**
   * Build an unsigned Transaction for the invest instruction.
   * The frontend will sign it with Phantom and submit to Solana.
   * @returns base64-encoded serialized Transaction (not signed by the investor).
   */
  async buildInvestTx(
    campaignId: string,
    investor: string,
    amount: number,
    tokenMint: string,
  ): Promise<string> {
    if (!this.anchorClient) {
      throw new Error('Anchor client not available — cannot build transaction');
    }

    // Fetch campaign to get projectId
    const campaign = await this.solanaCampaignRepository.findOne({
      where: {campaignId},
    });
    if (!campaign) {
      throw new Error(`Campaign "${campaignId}" not found`);
    }

    const projectId = campaign.projectId;
    const investorUsdt = this.anchorClient.deriveAta(investor, tokenMint);

    // Build the raw invest instructions (off-chain, no signing)
    const ixns = await this.anchorClient.buildInvestInstruction(
      campaignId,
      projectId,
      amount,
      investorUsdt,
      investor,
    );

    // Create a Transaction with the instructions [setup (if needed), invest]
    const tx = new Transaction();
    for (const ixn of ixns) {
      tx.add(ixn);
    }
    tx.feePayer = new PublicKey(investor);

    // Get a fresh blockhash
    const {blockhash} = await this.anchorClient.connection.getLatestBlockhash();
    tx.recentBlockhash = blockhash;

    // Serialize without requiring all signatures (investor hasn't signed yet)
    return tx.serialize({requireAllSignatures: false}).toString('base64');
  }

  /**
   * Execute the on-chain invest instruction if the Anchor client is available.
   * Fetches the campaign to obtain projectId, derives the investor's ATA from
   * investor + tokenMint, and submits the transaction.
   */
  private async executeInvestOnChain(
    input: CreateInvestmentInput,
    investment: SolanaInvestment,
  ): Promise<void> {
    if (!this.anchorClient) {
      return; // DB-only mode
    }
    try {
      // Fetch campaign to get projectId
      const campaign = await this.solanaCampaignRepository.findOne({
        where: {campaignId: input.campaignId},
      });
      if (!campaign) {
        console.warn(`[Solana] Campaign "${input.campaignId}" not found — skipping on-chain invest.`);
        return;
      }
      const projectId = campaign.projectId;
      const investorUsdt = this.anchorClient.deriveAta(input.investor, input.tokenMint);
      const signature = await this.anchorClient.invest(
        input.campaignId,
        projectId,
        input.amount,
        investorUsdt,
        input.investor,
      );
      // Update DB record with txSignature
      await this.solanaInvestmentRepository.updateById(investment.id, {
        txSignature: signature,
        metadata: {
          ...((investment.metadata as Record<string, unknown>) ?? {}),
          onChainTx: {signature, method: 'invest', timestamp: new Date().toISOString()},
        },
      });
      console.log(`[Solana] Investment executed on-chain: ${signature}`);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : String(error);
      console.error(`[Solana] On-chain invest failed for campaign "${input.campaignId}": ${msg}`);
    }
  }
}
