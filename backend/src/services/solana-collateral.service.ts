import {inject, BindingScope, injectable} from '@loopback/core';
import {repository} from '@loopback/repository';
import {SolanaCollateral} from '../models';
import {COLLATERAL_STATES, CollateralState} from '../models/solana-collateral.model';
import {SolanaCampaignRepository, SolanaCollateralRepository} from '../repositories';
import {SolanaPdaService} from './solana-pda.service';
import {SolanaPermissionService, SOLANA_OPERATIONS} from './solana-permission.service';
import {SolanaTxService} from './solana-tx.service';
import {SolanaAnchorClientService} from '../solana/anchor-client.service';

// Re-export state types for controller consumption
export {COLLATERAL_STATES, CollateralState};

export type DepositCollateralInput = {
  campaignId: string;
  depositor: string;
  amount: number;
  collateralMint: string;
  metadata?: object;
};

export type ConfirmDepositInput = {
  txSignature: string;
  metadata?: object;
};

@injectable({scope: BindingScope.TRANSIENT})
export class SolanaCollateralService {
  constructor(
    @repository(SolanaCollateralRepository)
    private solanaCollateralRepository: SolanaCollateralRepository,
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
   * Record a collateral deposit in the campaign vault.
   * The campaign must exist and be in 'draft' state (collateral must be deposited before activation).
   */
  async deposit(
    input: DepositCollateralInput,
    callerRole?: string,
    triggeredBy?: string,
  ): Promise<SolanaCollateral> {
    this.validateCampaignId(input.campaignId);
    this.validateDepositor(input.depositor);
    this.validateAmount(input.amount);
    this.validateCollateralMint(input.collateralMint);

    // Check platform is active
    await this.solanaPermissionService.assertPlatformActive();

    // Validate that the referenced SolanaCampaign exists
    const campaign = await this.solanaCampaignRepository.findOne({
      where: {campaignId: input.campaignId},
    });

    if (!campaign) {
      throw new Error(
        `Solana campaign "${input.campaignId}" not found. Create the campaign first.`,
      );
    }

    // Collateral can only be deposited when the campaign is in 'draft' state
    if (campaign.state !== 'draft') {
      throw new Error(
        `Cannot deposit collateral in campaign "${input.campaignId}" with state "${campaign.state}". ` +
        `Collateral can only be deposited in 'draft' campaigns before activation.`,
      );
    }

    // Derive deterministic deposit ID
    const depositId = this.solanaPdaService.deriveDeterministicId(
      'collateral-deposit',
      [input.campaignId, input.depositor, String(input.amount), input.collateralMint],
    );

    // Check for duplicate deposit
    const existing = await this.solanaCollateralRepository.findOne({
      where: {depositId},
    });

    if (existing) {
      throw new Error(
        `Collateral deposit "${depositId}" already exists. A deposit with the same campaign, depositor, amount, and mint was already recorded.`,
      );
    }

    // Check permission if caller role is provided
    if (callerRole) {
      this.solanaPermissionService.assertRole(
        SOLANA_OPERATIONS.CAMPAIGN_DEPOSIT_COLLATERAL,
        callerRole,
      );
    }

    const deposit = await this.solanaCollateralRepository.create({
      depositId,
      campaignId: input.campaignId,
      depositor: input.depositor.trim(),
      amount: input.amount,
      collateralMint: input.collateralMint.trim(),
      status: 'pending',
      metadata: input.metadata ?? {},
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    // ── On-chain: depositCollateral via Anchor ────────────────────
    await this.executeDepositCollateralOnChain(input, deposit);

    // Audit trail
    await this.solanaTxService.logStateTransition({
      entityType: 'collateral',
      entityId: depositId,
      previousState: 'none',
      newState: 'pending',
      triggeredBy: triggeredBy ?? input.depositor,
      triggerRole: callerRole ?? 'system',
      metadata: {campaignId: input.campaignId, amount: input.amount},
    });

    return deposit;
  }

  /**
   * Get a collateral deposit by its deterministic depositId.
   */
  async getByDepositId(depositId: string): Promise<SolanaCollateral | null> {
    if (!depositId?.trim()) {
      throw new Error('depositId is required');
    }

    return this.solanaCollateralRepository.findOne({
      where: {depositId},
    });
  }

  /**
   * Get all collateral deposits for a given campaign.
   */
  async getByCampaignId(campaignId: string): Promise<SolanaCollateral[]> {
    if (!campaignId?.trim()) {
      throw new Error('campaignId is required');
    }

    return this.solanaCollateralRepository.find({
      where: {campaignId},
      order: ['createdAt DESC'],
    });
  }

  /**
   * Get total confirmed collateral amount for a campaign.
   */
  async getTotalCollateral(campaignId: string): Promise<number> {
    if (!campaignId?.trim()) {
      throw new Error('campaignId is required');
    }

    const deposits = await this.solanaCollateralRepository.find({
      where: {campaignId, status: 'confirmed'},
    });

    return deposits.reduce((sum, d) => sum + d.amount, 0);
  }

  /**
   * List all collateral deposits.
   */
  async findAll(): Promise<SolanaCollateral[]> {
    return this.solanaCollateralRepository.find({
      order: ['createdAt DESC'],
    });
  }

  /**
   * Confirm a pending deposit after on-chain transaction confirmation.
   */
  async confirmDeposit(
    depositId: string,
    input: ConfirmDepositInput,
    callerRole?: string,
    triggeredBy?: string,
  ): Promise<SolanaCollateral> {
    if (!depositId?.trim()) {
      throw new Error('depositId is required');
    }
    if (!input.txSignature?.trim()) {
      throw new Error('txSignature is required to confirm a deposit');
    }

    // Check platform is active
    await this.solanaPermissionService.assertPlatformActive();

    const deposit = await this.solanaCollateralRepository.findOne({
      where: {depositId},
    });

    if (!deposit) {
      throw new Error(`Collateral deposit "${depositId}" not found`);
    }

    if (deposit.status !== 'pending') {
      throw new Error(
        `Cannot confirm deposit "${depositId}" with status "${deposit.status}". Only 'pending' deposits can be confirmed.`,
      );
    }

    // Check permission if caller role is provided
    if (callerRole) {
      this.solanaPermissionService.assertRole(
        SOLANA_OPERATIONS.CAMPAIGN_DEPOSIT_COLLATERAL,
        callerRole,
      );
    }

    const previousStatus = deposit.status;

    await this.solanaCollateralRepository.updateById(deposit.id, {
      status: 'confirmed',
      txSignature: input.txSignature.trim(),
      metadata: {...(deposit.metadata as object ?? {}), ...(input.metadata ?? {})},
      updatedAt: new Date(),
    });

    const updated = await this.solanaCollateralRepository.findById(deposit.id);

    // Audit trail
    await this.solanaTxService.logStateTransition({
      entityType: 'collateral',
      entityId: depositId,
      previousState: previousStatus,
      newState: 'confirmed',
      triggeredBy: triggeredBy ?? 'system',
      triggerRole: callerRole ?? 'system',
      metadata: {campaignId: deposit.campaignId, txSignature: input.txSignature},
    });

    return updated;
  }

  /**
   * Release all confirmed collateral for a campaign (when campaign completes or closes).
   */
  async releaseCollateral(
    campaignId: string,
    callerRole?: string,
    triggeredBy?: string,
  ): Promise<number> {
    if (!campaignId?.trim()) {
      throw new Error('campaignId is required');
    }

    // Check platform is active
    await this.solanaPermissionService.assertPlatformActive();

    const confirmedDeposits = await this.solanaCollateralRepository.find({
      where: {campaignId, status: 'confirmed'},
    });

    if (confirmedDeposits.length === 0) {
      throw new Error(
        `No confirmed collateral deposits found for campaign "${campaignId}" to release.`,
      );
    }

    // Check permission if caller role is provided
    if (callerRole) {
      this.solanaPermissionService.assertRole(
        SOLANA_OPERATIONS.STATE_TRANSITION_COLLATERAL,
        callerRole,
      );
    }

    let releasedCount = 0;
    for (const deposit of confirmedDeposits) {
      await this.solanaCollateralRepository.updateById(deposit.id, {
        status: 'released',
        updatedAt: new Date(),
      });

      // Audit trail per deposit
      await this.solanaTxService.logStateTransition({
        entityType: 'collateral',
        entityId: deposit.depositId,
        previousState: 'confirmed',
        newState: 'released',
        triggeredBy: triggeredBy ?? 'system',
        triggerRole: callerRole ?? 'system',
        metadata: {campaignId, amount: deposit.amount},
      });

      releasedCount++;
    }

    return releasedCount;
  }

  private validateCampaignId(campaignId: string): asserts campaignId is string {
    if (!campaignId?.trim()) {
      throw new Error('campaignId is required');
    }
  }

  private validateDepositor(depositor: string): asserts depositor is string {
    if (!depositor?.trim()) {
      throw new Error('Depositor wallet address is required');
    }
  }

  private validateAmount(amount: number): asserts amount is number {
    if (amount == null || amount <= 0) {
      throw new Error('Collateral amount must be a positive number');
    }
    if (!Number.isInteger(amount)) {
      throw new Error('Collateral amount must be an integer (use smallest token units)');
    }
  }

  private validateCollateralMint(mint: string): asserts mint is string {
    if (!mint?.trim()) {
      throw new Error('Collateral mint address is required');
    }
  }

  // ─── On-chain helpers ────────────────────────────────────────────

  /**
   * Execute the on-chain depositCollateral instruction if the Anchor client is available.
   * Derives the depositor's Associated Token Account from depositor + collateralMint.
   */
  /**
   * Execute the on-chain depositCollateral instruction if the Anchor client is available.
   * Derives the depositor's Associated Token Account from depositor + collateralMint.
   * Throws on failure - does not swallow errors.
   */
  async executeDepositCollateralOnChain(
    input: DepositCollateralInput,
    deposit: SolanaCollateral,
  ): Promise<string> {
    if (!this.anchorClient) {
      throw new Error('Solana client not available');
    }
    const depositorAta = this.anchorClient.deriveAta(input.depositor, input.collateralMint);
    const signature = await this.anchorClient.depositCollateral(
      input.campaignId,
      input.amount,
      depositorAta,
    );
    // Update DB record with txSignature
    await this.solanaCollateralRepository.updateById(deposit.id, {
      txSignature: signature,
      metadata: {
        ...((deposit.metadata as Record<string, unknown>) ?? {}),
        onChainTx: {signature, method: 'depositCollateral', timestamp: new Date().toISOString()},
      },
    });
    console.log(`[Solana] Collateral deposited on-chain: ${signature}`);
    return signature;
  }

  /**
   * Deposit collateral using the backend wallet as the depositor.
   * This is used by the Launch Service where the platform authority (backend wallet)
   * must be the signer for the depositCollateral instruction.
   */
  async depositFromBackend(
    campaignId: string,
    amount: number,
    collateralMint: string,
    callerRole?: string,
    triggeredBy?: string,
  ): Promise<{deposit: SolanaCollateral; signature: string}> {
    if (!this.anchorClient) {
      throw new Error('Solana client not available');
    }

    const campaign = await this.solanaCampaignRepository.findOne({
      where: {campaignId},
    });

    if (!campaign) {
      throw new Error(`Solana campaign "${campaignId}" not found`);
    }

    // Allow deposit in draft or collateral_pending state
    if (!['draft', 'collateral_pending'].includes(campaign.state)) {
      throw new Error(
        `Cannot deposit collateral in campaign "${campaignId}" with state "${campaign.state}". ` +
        `Collateral can only be deposited in 'draft' or 'collateral_pending' campaigns.`,
      );
    }

    const backendWallet = this.anchorClient.getAuthority();
    if (!backendWallet) {
      throw new Error('Backend wallet not available');
    }
    const depositor = backendWallet.toBase58();

    await this.solanaPermissionService.assertPlatformActive();

    if (callerRole) {
      this.solanaPermissionService.assertRole(
        SOLANA_OPERATIONS.CAMPAIGN_DEPOSIT_COLLATERAL,
        callerRole,
      );
    }

    const depositId = this.solanaPdaService.deriveDeterministicId(
      'collateral-deposit',
      [campaignId, depositor, String(amount), collateralMint],
    );

    // Check for existing confirmed deposit with same params
    const existing = await this.solanaCollateralRepository.findOne({
      where: {depositId, status: 'confirmed'},
    });

    if (existing) {
      return {deposit: existing, signature: existing.txSignature!};
    }

    // Check for pending deposit with same params
    let deposit = await this.solanaCollateralRepository.findOne({
      where: {depositId},
    });

    if (!deposit) {
      deposit = await this.solanaCollateralRepository.create({
        depositId,
        campaignId,
        depositor,
        amount,
        collateralMint,
        status: 'pending',
        metadata: {source: 'launch-service', backendWallet: true},
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    } else if (deposit.status !== 'pending') {
      // Already confirmed or released
      return {deposit, signature: deposit.txSignature!};
    }

    // Execute on-chain deposit
    const signature = await this.executeDepositCollateralOnChain(
      {campaignId, depositor, amount, collateralMint},
      deposit,
    );

    // Update to confirmed
    await this.solanaCollateralRepository.updateById(deposit.id, {
      status: 'confirmed',
      txSignature: signature,
      updatedAt: new Date(),
    });

    const confirmed = await this.solanaCollateralRepository.findById(deposit.id);

    // Audit trail
    await this.solanaTxService.logStateTransition({
      entityType: 'collateral',
      entityId: depositId,
      previousState: 'pending',
      newState: 'confirmed',
      triggeredBy: triggeredBy ?? 'system',
      triggerRole: callerRole ?? 'system',
      metadata: {campaignId, amount, txSignature: signature, backendWallet: true},
    });

    return {deposit: confirmed, signature};
  }
}
