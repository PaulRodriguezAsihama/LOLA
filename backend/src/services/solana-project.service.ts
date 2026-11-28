import {inject, BindingScope, injectable} from '@loopback/core';
import {repository} from '@loopback/repository';
import {SolanaProject} from '../models';
import {SolanaProjectRepository} from '../repositories';
import {SolanaPdaService} from './solana-pda.service';
import {SolanaPermissionService, SOLANA_OPERATIONS} from './solana-permission.service';
import {SolanaTxService} from './solana-tx.service';
import {SolanaAnchorClientService} from '../solana/anchor-client.service';

const VALID_STATUSES = ['active', 'paused', 'closed'] as const;
export type SolanaProjectStatus = typeof VALID_STATUSES[number];

/**
 * Allowed project state transitions.
 * Key: current status, Value: list of allowed next statuses.
 */
const PROJECT_STATE_TRANSITIONS: Record<SolanaProjectStatus, SolanaProjectStatus[]> = {
  active: ['paused', 'closed'],
  paused: ['active', 'closed'],
  closed: [],
};

export type CreateSolanaProjectInput = {
  name: string;
  symbol: string;
  supply: number;
  decimals?: number;
  authority: string;
  platformId: string;
  metadata?: object;
  /** On-chain: token price in smallest units (default 1). */
  tokenPrice?: number;
  /** On-chain: mint address of the collateral token (e.g. USDT). Required for on-chain execution. */
  collateralMint?: string;
  /** On-chain: URI for project metadata (default ''). */
  uri?: string;
};

@injectable({scope: BindingScope.TRANSIENT})
export class SolanaProjectService {
  constructor(
    @repository(SolanaProjectRepository)
    private solanaProjectRepository: SolanaProjectRepository,
    @inject('services.SolanaPdaService')
    private solanaPdaService: SolanaPdaService,
    @inject('services.SolanaPermissionService')
    private solanaPermissionService: SolanaPermissionService,
    @inject('services.SolanaTxService')
    private solanaTxService: SolanaTxService,
    @inject('services.SolanaAnchorClientService', {optional: true})
    private anchorClient?: SolanaAnchorClientService,
  ) {}

  async create(input: CreateSolanaProjectInput): Promise<SolanaProject> {
    this.validateName(input.name);
    this.validateSymbol(input.symbol);
    this.validateSupply(input.supply);
    this.validateAuthority(input.authority);
    this.validatePlatformId(input.platformId);

    const decimals = input.decimals ?? 9;
    this.validateDecimals(decimals);

    // Derive deterministic IDs using SolanaPdaService
    const projectId = this.solanaPdaService.deriveDeterministicId(
      'solana-project',
      [input.symbol, input.authority],
    );

    // Check for existing project (idempotent: return existing if found)
    const existing = await this.solanaProjectRepository.findOne({
      where: {projectId},
    });

    if (existing) {
      console.log(`[Solana] Project "${projectId}" already exists in DB — returning existing (idempotent)`);
      // If on-chain hasn't been executed or failed, try again
      const metadata = (existing.metadata as Record<string, unknown>) ?? {};
      const hasOnChainTx = !!metadata.onChainTx;
      const hasOnChainError = !!metadata.onChainError;
      if (!hasOnChainTx || hasOnChainError) {
        await this.executeCreateProjectOnChain(input, projectId, decimals, existing);
      }
      return existing;
    }

    // Derive PDA addresses
    const projectPda = this.solanaPdaService.deriveProjectPda(projectId);
    const mintPda = this.solanaPdaService.deriveMintPda(projectId);
    const metadataPda = this.solanaPdaService.deriveMetadataPda(projectId);

    const savedProject = await this.solanaProjectRepository.create({
      projectId,
      name: input.name,
      symbol: input.symbol.toUpperCase(),
      supply: input.supply,
      decimals,
      projectPda,
      mintPda,
      metadataPda,
      authority: input.authority,
      status: 'active',
      platformId: input.platformId,
      metadata: input.metadata ?? {},
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    // ── On-chain: createProject via Anchor ────────────────────────
    await this.executeCreateProjectOnChain(input, projectId, decimals, savedProject);

    return savedProject;
  }

  /**
   * Execute the on-chain createProject instruction if the Anchor client is
   * available and required fields (collateralMint) are present.
   */
  private async executeCreateProjectOnChain(
    input: CreateSolanaProjectInput,
    projectId: string,
    decimals: number,
    savedProject: SolanaProject,
  ): Promise<void> {
    if (!this.anchorClient) {
      return; // Anchor client not configured — DB-only mode
    }
    const collateralMint = input.collateralMint;
    if (!collateralMint) {
      console.warn('[Solana] collateralMint not provided — skipping on-chain createProject. ' +
        'Set collateralMint in the request body to enable on-chain execution.');
      return;
    }
    const tokenPrice = input.tokenPrice ?? 1;
    const uri = input.uri ?? '';
    try {
      const signature = await this.anchorClient.createProject(
        projectId,
        input.name,
        input.symbol,
        input.supply,
        decimals,
        input.authority,
        input.platformId,
        uri,
        tokenPrice,
        collateralMint,
      );
      // Store the on-chain signature in metadata for traceability
      const currentMetadata = (savedProject.metadata as Record<string, unknown>) ?? {};
      await this.solanaProjectRepository.updateById(savedProject.id, {
        metadata: {
          ...currentMetadata,
          onChainTx: {
            signature,
            method: 'createProject',
            timestamp: new Date().toISOString(),
          },
        },
      });
      console.log(`[Solana] Project created on-chain: ${signature}`);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : String(error);
      console.error(`[Solana] On-chain createProject failed for "${projectId}": ${msg}`);
      // DB record was already created — the on-chain failure is logged but
      // does not block the API response. The operation can be retried via
      // a background worker or admin endpoint.
    }
  }

  async getByProjectId(projectId: string): Promise<SolanaProject | null> {
    if (!projectId?.trim()) {
      throw new Error('projectId is required');
    }

    return this.solanaProjectRepository.findOne({
      where: {projectId},
    });
  }

  async getByProjectPda(projectPda: string): Promise<SolanaProject | null> {
    if (!projectPda?.trim()) {
      throw new Error('projectPda is required');
    }

    return this.solanaProjectRepository.findOne({
      where: {projectPda},
    });
  }

  async findAll(): Promise<SolanaProject[]> {
    return this.solanaProjectRepository.find({
      order: ['createdAt DESC'],
    });
  }

  async updateStatus(
    projectId: string,
    status: SolanaProjectStatus,
    callerRole?: string,
    triggeredBy?: string,
  ): Promise<void> {
    if (!VALID_STATUSES.includes(status)) {
      throw new Error(
        `Invalid status "${status}". Valid statuses: ${VALID_STATUSES.join(', ')}`,
      );
    }

    const project = await this.solanaProjectRepository.findOne({
      where: {projectId},
    });

    if (!project) {
      throw new Error(`Solana project "${projectId}" not found`);
    }

    const previousStatus = project.status as SolanaProjectStatus;

    // Skip if no actual change
    if (previousStatus === status) {
      return;
    }

    // Validate state transition
    this.validateStateTransition(previousStatus, status);

    // Check permissions if caller role is provided
    if (callerRole) {
      if (status === 'paused') {
        this.solanaPermissionService.assertRole(
          SOLANA_OPERATIONS.PROJECT_PAUSE,
          callerRole,
        );
      } else if (status === 'closed') {
        this.solanaPermissionService.assertRole(
          SOLANA_OPERATIONS.PROJECT_CLOSE,
          callerRole,
        );
      } else if (status === 'active' && previousStatus === 'paused') {
        this.solanaPermissionService.assertRole(
          SOLANA_OPERATIONS.PROJECT_RESUME,
          callerRole,
        );
      }
    }

    // Check platform is active for mutating operations
    await this.solanaPermissionService.assertPlatformActive();

    await this.solanaProjectRepository.updateById(project.id, {
      status,
      updatedAt: new Date(),
    });

    // Audit trail: log the state transition
    await this.solanaTxService.logStateTransition({
      entityType: 'project',
      entityId: projectId,
      previousState: previousStatus,
      newState: status,
      triggeredBy: triggeredBy ?? 'system',
      triggerRole: callerRole ?? 'system',
      metadata: {
        projectName: project.name,
        symbol: project.symbol,
      },
    });
  }

  /**
   * Validate that the project state transition is legal.
   * Throws if the transition is not in the allowed matrix.
   */
  private validateStateTransition(
    current: SolanaProjectStatus,
    next: SolanaProjectStatus,
  ): void {
    const allowed = PROJECT_STATE_TRANSITIONS[current];

    if (!allowed || !allowed.includes(next)) {
      throw new Error(
        `Invalid project state transition from "${current}" to "${next}". ` +
        `Allowed transitions from "${current}": ${(allowed ?? []).join(', ') || 'none (terminal state)'}`,
      );
    }
  }

  private validateName(name: string): asserts name is string {
    if (!name?.trim()) {
      throw new Error('Project name is required');
    }

    if (name.trim().length < 2) {
      throw new Error('Project name must be at least 2 characters long');
    }

    if (name.trim().length > 255) {
      throw new Error('Project name must not exceed 255 characters');
    }
  }

  private validateSymbol(symbol: string): asserts symbol is string {
    if (!symbol?.trim()) {
      throw new Error('Project symbol is required');
    }

    const cleaned = symbol.trim().toUpperCase();
    if (!/^[A-Z0-9]{2,10}$/.test(cleaned)) {
      throw new Error(
        'Project symbol must be 2-10 alphanumeric characters',
      );
    }
  }

  private validateSupply(supply: number): asserts supply is number {
    if (supply == null || supply <= 0) {
      throw new Error('Supply must be a positive number');
    }

    if (!Number.isInteger(supply)) {
      throw new Error('Supply must be an integer');
    }
  }

  private validateDecimals(decimals: number): asserts decimals is number {
    if (decimals < 0 || decimals > 18) {
      throw new Error('Decimals must be between 0 and 18');
    }

    if (!Number.isInteger(decimals)) {
      throw new Error('Decimals must be an integer');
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
}
