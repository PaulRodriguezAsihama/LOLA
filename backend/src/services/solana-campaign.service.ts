import {inject, BindingScope, injectable} from '@loopback/core';
import {repository} from '@loopback/repository';
import {HttpErrors} from '@loopback/rest';
import {SolanaCampaign} from '../models';
import {SOLANA_CAMPAIGN_STATES, SolanaCampaignState} from '../models/solana-campaign.model';
import {SolanaCampaignRepository, SolanaProjectRepository} from '../repositories';
import {CampaignTemplateService} from './campaign-template.service';
import {SolanaPdaService} from './solana-pda.service';
import {SolanaPermissionService, SOLANA_OPERATIONS} from './solana-permission.service';
import {SolanaTxService} from './solana-tx.service';
import {SolanaAnchorClientService} from '../solana/anchor-client.service';
import {deriveTemplatePda} from '../solana/pda';
import {PublicKey} from '@solana/web3.js';

// Re-export state types for controller consumption
export {SOLANA_CAMPAIGN_STATES, SolanaCampaignState};

export type CreateSolanaCampaignInput = {
  projectId: string;
  templateId: string;
  name: string;
  description?: string;
  fundingGoal: number;
  minFundingGoal?: number;
  startDate: Date;
  endDate: Date;
  authority: string;
  platformId: string;
  metadata?: object;
  /** On-chain: amount of collateral to deposit in smallest token units. */
  collateralAmount?: number;
  /** On-chain: token price in smallest units (default 1). */
  tokenPrice?: number;
  /** On-chain: mint address of the collateral token (e.g. USDT). Required for on-chain execution. */
  collateralMint?: string;
  /** Internal: mark as test/E2E data for cleanup. */
  isTest?: boolean;
};

/**
 * Memecoins are the only campaigns allowed to run without collateral; project
 * tokens must always be backed by it. The admin wizard tags meme campaigns
 * `meme-launch` and meme projects `meme`, so both count.
 */
export function isMemeCampaignMetadata(metadata: unknown): boolean {
  const meta = (metadata ?? {}) as Record<string, unknown>;
  const norm = (v: unknown) => String(v ?? '').trim().toLowerCase();
  const memeKinds = ['meme', 'meme-launch'];
  return memeKinds.includes(norm(meta.kind)) || memeKinds.includes(norm(meta.type));
}

@injectable({scope: BindingScope.TRANSIENT})
export class SolanaCampaignService {
  constructor(
    @repository(SolanaCampaignRepository)
    private solanaCampaignRepository: SolanaCampaignRepository,
    @repository(SolanaProjectRepository)
    private solanaProjectRepository: SolanaProjectRepository,
    @inject('services.CampaignTemplateService')
    private campaignTemplateService: CampaignTemplateService,
    @inject('services.SolanaPdaService')
    private solanaPdaService: SolanaPdaService,
    @inject('services.SolanaPermissionService')
    private solanaPermissionService: SolanaPermissionService,
    @inject('services.SolanaTxService')
    private solanaTxService: SolanaTxService,
    @inject('services.SolanaAnchorClientService', {optional: true})
    private anchorClient?: SolanaAnchorClientService,
  ) {}

  async create(input: CreateSolanaCampaignInput, callerRole?: string): Promise<SolanaCampaign> {
    this.validateName(input.name);
    this.validateFundingGoal(input.fundingGoal);
    this.validateDates(input.startDate, input.endDate);
    this.validateAuthority(input.authority);
    this.validatePlatformId(input.platformId);
    this.validateCollateralRule(input);

    // Check permissions if caller role is provided
    if (callerRole) {
      this.solanaPermissionService.assertRole(SOLANA_OPERATIONS.CAMPAIGN_CREATE, callerRole);
    }

    // Check platform is active
    await this.solanaPermissionService.assertPlatformActive();

    // Validate that the referenced SolanaProject exists
    const project = await this.solanaProjectRepository.findOne({
      where: {projectId: input.projectId},
    });

    if (!project) {
      throw new Error(`Solana project "${input.projectId}" not found. Create the project first.`);
    }

    // Validate that the referenced CampaignTemplate exists and is active
    const template = await this.campaignTemplateService.getLatest(input.templateId);

    if (!template) {
      throw new Error(`Campaign template "${input.templateId}" not found. Register the template first.`);
    }

    if (template.status !== 'active') {
      throw new Error(
        `Campaign template "${input.templateId}" is not active (status: ${template.status}). Use an active template.`,
      );
    }

    // Derive deterministic campaign ID
    const campaignId = this.solanaPdaService.deriveDeterministicId('solana-campaign', [
      input.projectId,
      input.name,
      input.authority,
    ]);

    // Check for existing campaign (idempotent: return existing if found)
    const existing = await this.solanaCampaignRepository.findOne({
      where: {campaignId},
    });

    if (existing) {
      console.log(`[Solana] Campaign "${campaignId}" already exists in DB — returning existing (idempotent)`);
      // If on-chain hasn't been executed or failed, try again
      const metadata = (existing.metadata as Record<string, unknown>) ?? {};
      const hasOnChainTx = !!metadata.onChainTx;
      const hasOnChainError = !!metadata.onChainError;
      if (!hasOnChainTx || hasOnChainError) {
        await this.executeCreateCampaignOnChain(input, campaignId, existing);
      }
      return existing;
    }

    // Derive PDA addresses
    const campaignPda = this.solanaPdaService.deriveCampaignPda(input.projectId, campaignId);
    const vaultPda = this.solanaPdaService.deriveVaultPda(campaignId);

    const savedCampaign = await this.solanaCampaignRepository.create({
      campaignId,
      projectId: input.projectId,
      templateId: input.templateId,
      name: input.name.trim(),
      description: input.description?.trim(),
      fundingGoal: input.fundingGoal,
      minFundingGoal: input.minFundingGoal,
      startDate: new Date(input.startDate),
      endDate: new Date(input.endDate),
      state: 'draft',
      campaignPda,
      vaultPda,
      authority: input.authority,
      platformId: input.platformId,
      metadata: input.metadata ?? {},
      isTest: input.isTest ?? false,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    // ── On-chain: createCampaign via Anchor ───────────────────────
    await this.executeCreateCampaignOnChain(input, campaignId, savedCampaign);

    return savedCampaign;
  }

  async getByCampaignId(campaignId: string): Promise<SolanaCampaign | null> {
    if (!campaignId?.trim()) {
      throw new Error('campaignId is required');
    }

    return this.solanaCampaignRepository.findOne({
      where: {campaignId},
    });
  }

  async findByProjectId(projectId: string): Promise<SolanaCampaign[]> {
    if (!projectId?.trim()) {
      throw new Error('projectId is required');
    }

    return this.solanaCampaignRepository.find({
      where: {projectId},
      order: ['createdAt DESC'],
    });
  }

  async getByCampaignPda(campaignPda: string): Promise<SolanaCampaign | null> {
    if (!campaignPda?.trim()) {
      throw new Error('campaignPda is required');
    }

    return this.solanaCampaignRepository.findOne({
      where: {campaignPda},
    });
  }

  async findAll(): Promise<SolanaCampaign[]> {
    return this.solanaCampaignRepository.find({
      order: ['createdAt DESC'],
    });
  }

  async updateState(
    campaignId: string,
    state: SolanaCampaignState,
    callerRole?: string,
    triggeredBy?: string,
  ): Promise<void> {
    if (!SOLANA_CAMPAIGN_STATES.includes(state)) {
      throw new Error(`Invalid state "${state}". Valid states: ${SOLANA_CAMPAIGN_STATES.join(', ')}`);
    }

    const campaign = await this.solanaCampaignRepository.findOne({
      where: {campaignId},
    });

    if (!campaign) {
      throw new Error(`Solana campaign "${campaignId}" not found`);
    }

    const previousState = campaign.state as SolanaCampaignState;

    // Skip if no actual change
    if (previousState === state) {
      return;
    }

    // Validate state transition
    this.validateStateTransition(previousState, state);

    // Block direct transitions to states that require on-chain orchestration
    // These must go through the Launch Service which handles collateral deposit + activation
    const blockedDirectStates: SolanaCampaignState[] = ['active', 'collateral_pending'];
    if (blockedDirectStates.includes(state)) {
      throw new Error(
        `Direct transition to "${state}" is not allowed. ` +
          `Use the launch endpoint POST /solana-campaigns/${campaignId}/launch ` +
          `which handles collateral deposit and on-chain activation atomically.`,
      );
    }

    // Check permissions if caller role is provided
    if (callerRole) {
      // Map state transitions to operations
      if (state === 'cancelled') {
        this.solanaPermissionService.assertRole(SOLANA_OPERATIONS.CAMPAIGN_CANCEL, callerRole);
      } else if (
        state === 'settlement_pending' ||
        state === 'settled' ||
        state === 'success' ||
        state === 'partial_success' ||
        state === 'failed'
      ) {
        this.solanaPermissionService.assertRole(SOLANA_OPERATIONS.CAMPAIGN_CLOSE, callerRole);
      }
    }

    // Check platform is active for mutating operations
    await this.solanaPermissionService.assertPlatformActive();

    await this.solanaCampaignRepository.updateById(campaign.id, {
      state,
      updatedAt: new Date(),
    });

    // Audit trail: log the state transition
    await this.solanaTxService.logStateTransition({
      entityType: 'campaign',
      entityId: campaignId,
      previousState,
      newState: state,
      triggeredBy: triggeredBy ?? 'system',
      triggerRole: callerRole ?? 'system',
      metadata: {
        campaignName: campaign.name,
        projectId: campaign.projectId,
      },
    });
  }

  /**
   * Mirror a state the campaign already reached ON-CHAIN into the DB.
   *
   * Unlike updateState(), this does not block `active` / `collateral_pending`:
   * it is meant for the launch service, right after it confirmed the on-chain
   * transition (deposit / activate_campaign). It still validates the transition
   * and writes the audit trail.
   */
  async syncStateFromChain(
    campaignId: string,
    state: SolanaCampaignState,
    callerRole?: string,
    triggeredBy?: string,
  ): Promise<void> {
    if (!SOLANA_CAMPAIGN_STATES.includes(state)) {
      throw new Error(`Invalid state "${state}". Valid states: ${SOLANA_CAMPAIGN_STATES.join(', ')}`);
    }

    const campaign = await this.solanaCampaignRepository.findOne({
      where: {campaignId},
    });

    if (!campaign) {
      throw new Error(`Solana campaign "${campaignId}" not found`);
    }

    const previousState = campaign.state as SolanaCampaignState;
    if (previousState === state) {
      return;
    }

    this.validateStateTransition(previousState, state);

    await this.solanaCampaignRepository.updateById(campaign.id, {
      state,
      updatedAt: new Date(),
    });

    await this.solanaTxService.logStateTransition({
      entityType: 'campaign',
      entityId: campaignId,
      previousState,
      newState: state,
      triggeredBy: triggeredBy ?? 'system',
      triggerRole: callerRole ?? 'system',
      metadata: {
        campaignName: campaign.name,
        projectId: campaign.projectId,
        source: 'on-chain',
      },
    });
  }

  private validateStateTransition(current: SolanaCampaignState, next: SolanaCampaignState): void {
    // Canonical transitions — must match CampaignState in
    // programs/cattle_platform/src/state.rs (program is the source of truth).
    const allowedTransitions: Record<SolanaCampaignState, SolanaCampaignState[]> = {
      draft: ['collateral_pending', 'active', 'cancelled'],
      collateral_pending: ['active', 'cancelled'],
      active: ['partial_success', 'success', 'failed', 'cancelled'],
      partial_success: ['success', 'settlement_pending', 'failed', 'cancelled'],
      success: ['settlement_pending', 'failed', 'cancelled'],
      settlement_pending: ['settled', 'failed'],
      settled: [],
      failed: ['cancelled'],
      cancelled: [],
    };

    const allowed = allowedTransitions[current];

    if (!allowed || !allowed.includes(next)) {
      throw new Error(
        `Invalid state transition from "${current}" to "${next}". ` +
          `Allowed transitions from "${current}": ${(allowed ?? []).join(', ') || 'none'}`,
      );
    }
  }

  /**
   * Only memecoins may have 0 collateral. `undefined` is still allowed: that is
   * the DB-only creation used by the generic admin form and the E2E, where the
   * collateral is deposited afterwards via /solana-collateral/deposit.
   */
  private validateCollateralRule(input: CreateSolanaCampaignInput): void {
    const amount = input.collateralAmount;
    if (amount === undefined) {
      return;
    }
    if (!Number.isFinite(amount) || amount < 0) {
      throw new HttpErrors.UnprocessableEntity('collateralAmount debe ser un número mayor o igual a 0');
    }
    if (amount === 0 && !isMemeCampaignMetadata(input.metadata)) {
      throw new HttpErrors.UnprocessableEntity(
        'Esta campaña requiere colateral: solo las memecoins (metadata.kind "meme" o "meme-launch") pueden tener colateral 0.',
      );
    }
  }

  private validateName(name: string): asserts name is string {
    if (!name?.trim()) {
      throw new Error('Campaign name is required');
    }

    if (name.trim().length < 3) {
      throw new Error('Campaign name must be at least 3 characters long');
    }

    if (name.trim().length > 255) {
      throw new Error('Campaign name must not exceed 255 characters');
    }
  }

  private validateFundingGoal(goal: number): asserts goal is number {
    if (goal == null || goal <= 0) {
      throw new Error('Funding goal must be a positive number');
    }

    if (!Number.isInteger(goal)) {
      throw new Error('Funding goal must be an integer');
    }
  }

  private validateDates(startDate: Date, endDate: Date): void {
    const start = new Date(startDate);
    const end = new Date(endDate);

    if (isNaN(start.getTime())) {
      throw new Error('Start date is not a valid date');
    }

    if (isNaN(end.getTime())) {
      throw new Error('End date is not a valid date');
    }

    if (start >= end) {
      throw new Error('End date must be after start date');
    }
  }

  private validateAuthority(authority: string): asserts authority is string {
    if (!authority?.trim()) {
      throw new Error('Authority wallet address is required');
    }
  }

  private validatePlatformId(platformId: string): asserts platformId is string {
    if (!platformId?.trim()) {
      throw new Error('Platform ID is required');
    }
  }

  // ─── On-chain helpers ────────────────────────────────────────────

  /**
   * Execute the on-chain createCampaign instruction if the Anchor client is
   * available and required fields (collateralMint, collateralAmount) are present.
   * Verifies that the template PDA exists on-chain before attempting creation.
   * Stores on-chain result or error in campaign metadata for traceability.
   */
  private async executeCreateCampaignOnChain(
    input: CreateSolanaCampaignInput,
    campaignId: string,
    savedCampaign: SolanaCampaign,
  ): Promise<void> {
    if (!this.anchorClient) {
      return; // DB-only mode
    }
    const collateralMint = input.collateralMint;
    const collateralAmount = input.collateralAmount;
    if (!collateralMint || collateralAmount === undefined) {
      console.warn(
        '[Solana] collateralMint/collateralAmount not provided — skipping on-chain createCampaign. ' +
          'Set these fields in the request body to enable on-chain execution.',
      );
      return;
    }
    const tokenPrice = input.tokenPrice ?? 1;
    // Convert templateId string to deterministic u32 (required by Anchor program)
    const templateIdNum = this.templateIdToU32(input.templateId);

    // Verify template PDA exists on-chain before attempting createCampaign
    const templatePda = deriveTemplatePda(templateIdNum);
    const templateAccount = await this.anchorClient.connection.getAccountInfo(new PublicKey(templatePda));
    if (!templateAccount) {
      const errMsg =
        `Template PDA ${templatePda} (templateId=${templateIdNum}) not initialized on-chain. ` +
        `Run setup-policy-and-template or register the template first.`;
      console.error(`[Solana] ${errMsg}`);
      // Store error in metadata so the UI can surface it
      const currentMetadata = (savedCampaign.metadata as Record<string, unknown>) ?? {};
      await this.solanaCampaignRepository.updateById(savedCampaign.id, {
        metadata: {
          ...currentMetadata,
          onChainError: {
            method: 'createCampaign',
            error: errMsg,
            templateId: input.templateId,
            templatePda,
            timestamp: new Date().toISOString(),
          },
        },
      });
      // Throw to make the failure visible to the caller
      throw new Error(errMsg);
    }

    try {
      const signature = await this.anchorClient.createCampaign(
        campaignId,
        input.projectId,
        templateIdNum,
        input.name.trim(),
        input.fundingGoal,
        input.minFundingGoal ?? 0,
        Math.floor(new Date(input.startDate).getTime() / 1000),
        Math.floor(new Date(input.endDate).getTime() / 1000),
        input.authority,
        input.platformId,
        collateralAmount,
        tokenPrice,
        collateralMint,
      );
      const currentMetadata = (savedCampaign.metadata as Record<string, unknown>) ?? {};
      await this.solanaCampaignRepository.updateById(savedCampaign.id, {
        metadata: {
          ...currentMetadata,
          onChainTx: {
            signature,
            method: 'createCampaign',
            collateralAmount,
            timestamp: new Date().toISOString(),
          },
          onChainError: undefined, // clear any previous error
        },
      });
      console.log(`[Solana] Campaign created on-chain: ${signature}`);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : String(error);
      console.error(`[Solana] On-chain createCampaign failed for "${campaignId}": ${msg}`);
      // Store error in metadata
      const currentMetadata = (savedCampaign.metadata as Record<string, unknown>) ?? {};
      await this.solanaCampaignRepository.updateById(savedCampaign.id, {
        metadata: {
          ...currentMetadata,
          onChainError: {
            method: 'createCampaign',
            error: msg,
            templateId: input.templateId,
            templatePda: deriveTemplatePda(templateIdNum),
            timestamp: new Date().toISOString(),
          },
        },
      });
      throw error; // rethrow so caller knows
    }
  }

  /**
   * Execute the on-chain activateCampaign instruction.
   * This is now only called from the Launch Service after collateral is deposited.
   * Throws on failure - does not swallow errors.
   */
  async executeActivateCampaignOnChain(campaignId: string): Promise<string> {
    if (!this.anchorClient) {
      throw new Error('Solana client not available');
    }
    const signature = await this.anchorClient.activateCampaign(campaignId);
    console.log(`[Solana] Campaign activated on-chain: ${signature}`);
    return signature;
  }

  /**
   * Convert a templateId (string or number) to a deterministic u32 for on-chain use.
   * If the string is already numeric (e.g. "42"), parse it directly.
   * Otherwise, compute a stable FNV-1a-inspired hash that always maps the same
   * string to the same u32.
   */
  private templateIdToU32(templateId: string): number {
    const parsed = Number(templateId);
    if (!isNaN(parsed) && Number.isInteger(parsed) && parsed >= 0) {
      return parsed;
    }
    // FNV-1a-inspired 32-bit hash
    let hash = 0x811c9dc5; // offset basis
    for (let i = 0; i < templateId.length; i++) {
      hash ^= templateId.charCodeAt(i);
      hash = Math.imul(hash, 0x01000193); // FNV prime
    }
    return hash >>> 0; // unsigned 32-bit
  }
}
