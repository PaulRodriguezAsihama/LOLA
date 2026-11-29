import {inject, BindingScope, injectable} from '@loopback/core';
import {repository} from '@loopback/repository';
import {HttpErrors} from '@loopback/rest';
import {SolanaCampaignRepository, SolanaCollateralRepository} from '../repositories';
import {SolanaCampaign} from '../models';
import {
  isMemeCampaignMetadata,
  SolanaCampaignService,
  SolanaCampaignState,
  SOLANA_CAMPAIGN_STATES,
} from './solana-campaign.service';
import {SolanaCollateralService, DepositCollateralInput} from './solana-collateral.service';
import {SolanaAnchorClientService} from '../solana/anchor-client.service';
import {SolanaPdaService} from './solana-pda.service';
import {SolanaPermissionService, SOLANA_OPERATIONS} from './solana-permission.service';
import {SolanaTxService} from './solana-tx.service';
import {SolanaIndexerSyncService} from './solana-indexer-sync.service';
import {PlatformRegistryService} from './platform-registry.service';
import {PublicKey, Connection, Keypair} from '@solana/web3.js';
import {getAssociatedTokenAddressSync, getAccount, TOKEN_PROGRAM_ID} from '@solana/spl-token';
import {deriveCampaignPda, deriveVaultPda, derivePlatformPda, deriveMintPda} from '../solana/pda';

export type LaunchPreflightResult = {
  campaignId: string;
  dbState: SolanaCampaignState;
  onChainState: SolanaCampaignState;
  canLaunch: boolean;
  blockers: string[];
  warnings: string[];
  collateral: {
    mint: string;
    decimals: number;
    required: number;
    depositedOnChain: number;
    depositedInDb: number;
    remaining: number;
    backendBalance: number;
  };
  schedule: {
    startDate: string;
    endDate: string;
    startReached: boolean;
    endPassed: boolean;
  };
  authority: {
    backendWallet: string;
    platformOperationsAuthority: string;
    matches: boolean;
  };
  transactions: {
    depositSignature: string | null;
    activationSignature: string | null;
  };
  project: {
    mint: string;
    existsOnChain: boolean;
  };
};

export type LaunchExecutionResult = {
  success: boolean;
  campaignId: string;
  previousDbState: SolanaCampaignState;
  newDbState: SolanaCampaignState;
  onChainState: SolanaCampaignState;
  steps: {
    preflight: LaunchPreflightResult;
    deposit?: {
      attempted: boolean;
      signature?: string;
      error?: string;
      remainingAfterDeposit: number;
    };
    activation?: {
      attempted: boolean;
      signature?: string;
      error?: string;
    };
    reconciliation?: {
      attempted: boolean;
      error?: string;
    };
  };
  errors: string[];
  lastSyncedAt: string;
};

@injectable({scope: BindingScope.TRANSIENT})
export class SolanaCampaignLaunchService {
  constructor(
    @repository(SolanaCampaignRepository)
    private solanaCampaignRepository: SolanaCampaignRepository,
    @repository(SolanaCollateralRepository)
    private solanaCollateralRepository: SolanaCollateralRepository,
    @inject('services.SolanaCampaignService')
    private solanaCampaignService: SolanaCampaignService,
    @inject('services.SolanaCollateralService')
    private solanaCollateralService: SolanaCollateralService,
    @inject('services.SolanaAnchorClientService', {optional: true})
    private anchorClient?: SolanaAnchorClientService,
    @inject('services.SolanaPdaService')
    private solanaPdaService?: SolanaPdaService,
    @inject('services.SolanaPermissionService')
    private solanaPermissionService?: SolanaPermissionService,
    @inject('services.SolanaTxService')
    private solanaTxService?: SolanaTxService,
    @inject('services.SolanaIndexerSyncService')
    private solanaIndexerSyncService?: SolanaIndexerSyncService,
    @inject('services.PlatformRegistryService')
    private platformRegistryService?: PlatformRegistryService,
  ) {}

  /**
   * Preflight check before launching a campaign. Reads on-chain state and
   * validates all conditions. Never modifies state.
   */
  async getLaunchStatus(campaignId: string): Promise<LaunchPreflightResult> {
    const campaign = await this.solanaCampaignRepository.findOne({
      where: {campaignId},
    });

    if (!campaign) {
      throw new Error(`Campaign "${campaignId}" not found in database`);
    }

    if (!this.anchorClient) {
      throw new Error('Solana client not available (devnet authority not configured)');
    }

    // Fetch on-chain campaign account
    const onChainCampaign = await this.fetchOnChainCampaign(campaignId);

    // Fetch platform registry on-chain
    const onChainPlatform = await this.fetchOnChainPlatform();

    // Fetch vault to get collateral mint
    const vaultMint = await this.fetchVaultMint(campaignId);

    // Fetch backend wallet HNL balance
    const backendWallet = this.anchorClient.getAuthority();
    let backendHnlBalance = 0;
    if (backendWallet) {
      try {
        const ata = getAssociatedTokenAddressSync(new PublicKey(vaultMint), backendWallet);
        const balance = await this.anchorClient.connection.getTokenAccountBalance(ata);
        backendHnlBalance = Number(balance.value.amount);
      } catch {
        backendHnlBalance = 0;
      }
    }

    // Calculate collateral
    const required = Number(onChainCampaign.collateralAmount);
    const depositedOnChain = Number(onChainCampaign.collateralDeposited);
    const remaining = Math.max(0, required - depositedOnChain);

    // DB collateral
    const dbDeposits = await this.solanaCollateralRepository.find({
      where: {campaignId, status: 'confirmed'},
    });
    const depositedInDb = dbDeposits.reduce((sum, d) => sum + Number(d.amount), 0);

    // Project mint check
    const projectMint = await this.fetchProjectMint(campaign.projectId);

    // Determine states
    const dbState = campaign.state as SolanaCampaignState;
    const onChainState = this.mapOnChainState(onChainCampaign.state);
    const now = Math.floor(Date.now() / 1000);
    const startDate = Number(onChainCampaign.startDate);
    const endDate = Number(onChainCampaign.endDate);
    const startReached = now >= startDate;
    const endPassed = now >= endDate;

    // Check authority match
    const platformOpsAuth = onChainPlatform.operationsAuthority.toBase58();
    const backendWalletStr = backendWallet?.toBase58() ?? '';
    const authorityMatches = platformOpsAuth === backendWalletStr;

    // Determine blockers
    const blockers: string[] = [];
    const warnings: string[] = [];

    // State checks
    if (dbState !== onChainState) {
      warnings.push(`DB state (${dbState}) differs from on-chain state (${onChainState})`);
    }

    const terminalStates: SolanaCampaignState[] = ['settled', 'failed', 'cancelled', 'success', 'partial_success'];
    if (terminalStates.includes(onChainState)) {
      blockers.push(`Campaign is in terminal state ${onChainState} on-chain`);
    }

    if (onChainState === 'active') {
      // Idempotent: already active, just need reconciliation
    } else if (onChainState === 'collateral_pending') {
      // Can proceed to activation
    } else if (onChainState === 'draft') {
      // Need to deposit collateral first
    } else {
      blockers.push(`Campaign in unexpected on-chain state: ${onChainState}`);
    }

    // Schedule checks
    if (!startReached) {
      blockers.push(`Start date not reached (starts at ${new Date(startDate * 1000).toISOString()})`);
    }
    if (endPassed) {
      blockers.push(`Campaign end date has passed (ended at ${new Date(endDate * 1000).toISOString()})`);
    }

    // Vault mint must match expected collateral mint (HNL)
    const expectedCollateralMint = onChainPlatform.defaultCollateralMint.toBase58();
    if (vaultMint !== expectedCollateralMint) {
      blockers.push(
        `Vault mint (${vaultMint}) does not match platform default collateral mint (${expectedCollateralMint})`,
      );
    }

    // Authority match
    if (!authorityMatches) {
      blockers.push(
        `Platform operations authority (${platformOpsAuth}) does not match backend wallet (${backendWalletStr}). ` +
          `Only the operations authority can activate campaigns.`,
      );
    }

    // Backend balance check (only if deposit needed)
    if (remaining > 0 && backendHnlBalance < remaining) {
      blockers.push(
        `Insufficient HNL balance in backend wallet: ` +
          `have ${backendHnlBalance}, need ${remaining} (${(backendHnlBalance / 1e6).toFixed(6)} HNL available, ` +
          `${(remaining / 1e6).toFixed(6)} HNL required)`,
      );
    }

    // Project mint existence
    if (!projectMint) {
      blockers.push(`Project mint PDA for ${campaign.projectId} does not exist on-chain`);
    }

    // Project tokens must be backed by collateral; only memecoins may launch with 0.
    // (The program itself accepts collateral_amount == 0 for any campaign.)
    if (required === 0 && !this.isMemeLaunchCampaign(campaign)) {
      blockers.push(
        'Esta campaña no es una memecoin y tiene colateral 0 on-chain: los tokens de proyecto requieren colateral.',
      );
    }

    // Allow zero-collateral meme launches to skip collateral deposit/activation blockers
    const isMemeZeroCollateral = this.isMemeLaunchCampaign(campaign) && required === 0;
    if (isMemeZeroCollateral) {
      // For meme launches with zero collateral, direct activation from Draft is allowed on-chain
      // Remove collateral-related blockers if any slipped through
      blockers.splice(0, blockers.length, ...blockers.filter(b => !/collateral/i.test(b)));
      if (onChainState === 'draft' && dbState !== 'active') {
        // No collateral deposit needed
      }
    }

    const canLaunch = blockers.length === 0;

    // Get last transaction signatures from metadata
    const metadata = (campaign.metadata as Record<string, unknown>) ?? {};
    const launchMeta = (metadata.launch as Record<string, unknown>) ?? {};

    return {
      campaignId,
      dbState,
      onChainState,
      canLaunch,
      blockers,
      warnings,
      collateral: {
        mint: expectedCollateralMint,
        decimals: 6, // HNL/USDT has 6 decimals
        required,
        depositedOnChain,
        depositedInDb,
        remaining,
        backendBalance: backendHnlBalance,
      },
      schedule: {
        startDate: new Date(startDate * 1000).toISOString(),
        endDate: new Date(endDate * 1000).toISOString(),
        startReached,
        endPassed,
      },
      authority: {
        backendWallet: backendWalletStr,
        platformOperationsAuthority: platformOpsAuth,
        matches: authorityMatches,
      },
      transactions: {
        depositSignature: (launchMeta.depositSignature as string) ?? null,
        activationSignature: (launchMeta.activationSignature as string) ?? null,
      },
      project: {
        mint: projectMint ?? '',
        existsOnChain: !!projectMint,
      },
    };
  }

  /**
   * Execute the full launch sequence: deposit remaining collateral (if needed),
   * then activate the campaign. Verifies on-chain state at each step.
   */
  async launchCampaign(campaignId: string, callerRole?: string, triggeredBy?: string): Promise<LaunchExecutionResult> {
    if (!this.anchorClient) {
      throw new Error('Solana client not available');
    }
    if (!this.solanaPermissionService) {
      throw new Error('Permission service not available');
    }

    // Permission check
    this.solanaPermissionService.assertRole(SOLANA_OPERATIONS.CAMPAIGN_ACTIVATE, callerRole ?? 'SUPER');

    const preflight = await this.getLaunchStatus(campaignId);
    const errors: string[] = [];

    const campaign = await this.solanaCampaignRepository.findOne({
      where: {campaignId},
    });
    const previousDbState = campaign!.state as SolanaCampaignState;

    // If already active on-chain but not in DB, just reconcile
    if (preflight.onChainState === 'active' && previousDbState !== 'active') {
      const reconciliationResult = await this.reconcileCampaignState(campaignId);
      return {
        success: true,
        campaignId,
        previousDbState,
        newDbState: 'active',
        onChainState: 'active',
        steps: {
          preflight,
          reconciliation: {
            attempted: true,
            error: reconciliationResult.success ? undefined : reconciliationResult.error,
          },
        },
        errors: [],
        lastSyncedAt: new Date().toISOString(),
      };
    }

    // If already active in both, idempotent success
    if (preflight.onChainState === 'active' && previousDbState === 'active') {
      return {
        success: true,
        campaignId,
        previousDbState,
        newDbState: 'active',
        onChainState: 'active',
        steps: {
          preflight,
        },
        errors: [],
        lastSyncedAt: new Date().toISOString(),
      };
    }

    // Respect the preflight. Blockers used to be advisory (only the admin button
    // honoured them), so POST /launch could bypass rules such as the collateral one.
    if (!preflight.canLaunch) {
      throw new HttpErrors.UnprocessableEntity(
        `No se puede lanzar la campaña: ${preflight.blockers.join('; ')}`,
      );
    }

    // Step 1: Deposit remaining collateral if needed
    let depositSignature: string | undefined;
    let depositError: string | undefined;
    let remainingAfterDeposit = preflight.collateral.remaining;

    const isMemeZeroCollateralLaunch =
      this.isMemeLaunchCampaign(campaign) && Number(preflight.collateral.required) === 0;

    if (!isMemeZeroCollateralLaunch && preflight.collateral.remaining > 0) {
      try {
        const depositInput: DepositCollateralInput = {
          campaignId,
          depositor: preflight.authority.backendWallet,
          amount: preflight.collateral.remaining,
          collateralMint: preflight.collateral.mint,
          metadata: {
            source: 'launch-service',
            preflightRemaining: preflight.collateral.remaining,
          },
        };

        // Execute deposit via Anchor client directly (not via service to avoid double-wallet issue)
        depositSignature = await this.executeDepositCollateralDirect(
          campaignId,
          depositInput.amount,
          depositInput.collateralMint,
        );

        // Verify on-chain state changed to CollateralPending
        await this.waitForState(campaignId, 'collateral_pending', 30000);

        // Record/confirm the deposit in DB
        await this.recordOrConfirmDeposit(campaignId, depositInput, depositSignature);

        remainingAfterDeposit = 0;
      } catch (error: unknown) {
        const msg = error instanceof Error ? error.message : String(error);
        depositError = msg;
        errors.push(`Collateral deposit failed: ${msg}`);
      }
    }

    // Step 2: Activate campaign if deposit succeeded or wasn't needed
    let activationSignature: string | undefined;
    let activationError: string | undefined;
    let newDbState = previousDbState;

    if (!depositError) {
      try {
        if (isMemeZeroCollateralLaunch && preflight.onChainState === 'draft') {
          activationSignature = await this.anchorClient.activateCampaign(campaignId);
          await this.waitForState(campaignId, 'active', 60000);
        } else {
          activationSignature = await this.anchorClient.activateCampaign(campaignId);
          await this.waitForState(campaignId, 'active', 30000);
        }

        // Mirror the confirmed on-chain activation into the DB. updateState()
        // blocks direct transitions to `active` (it points callers to this
        // launch flow), so use syncStateFromChain here.
        await this.solanaCampaignService.syncStateFromChain(campaignId, 'active', callerRole, triggeredBy);

        newDbState = 'active';
      } catch (error: unknown) {
        const msg = error instanceof Error ? error.message : String(error);
        activationError = msg;
        errors.push(`Campaign activation failed: ${msg}`);
      }
    } else {
      // Deposit failed, campaign should be in collateral_pending on-chain
      const currentOnChain = await this.fetchOnChainCampaign(campaignId);
      newDbState = this.mapOnChainState(currentOnChain.state);
      // Update DB to match on-chain if it progressed
      if (newDbState !== previousDbState) {
        await this.solanaCampaignService.syncStateFromChain(campaignId, newDbState, callerRole, triggeredBy);
      }
    }

    // Final reconciliation if activation succeeded
    let reconciliationError: string | undefined;
    if (activationSignature && !activationError) {
      try {
        await this.reconcileCampaignState(campaignId);
      } catch (error: unknown) {
        const msg = error instanceof Error ? error.message : String(error);
        reconciliationError = msg;
        errors.push(`Post-launch reconciliation failed: ${msg}`);
      }
    }

    // Store launch metadata
    await this.updateLaunchMetadata(campaignId, {
      depositSignature: depositSignature ?? null,
      activationSignature: activationSignature ?? null,
      lastAttemptAt: new Date().toISOString(),
      lastError: errors.length > 0 ? errors.join('; ') : null,
    });

    return {
      success: errors.length === 0,
      campaignId,
      previousDbState,
      newDbState,
      onChainState: preflight.onChainState === 'active' ? 'active' : activationSignature ? 'active' : newDbState,
      steps: {
        preflight,
        deposit:
          preflight.collateral.remaining > 0
            ? {
                attempted: true,
                signature: depositSignature,
                error: depositError,
                remainingAfterDeposit,
              }
            : undefined,
        activation: {
          attempted: !depositError,
          signature: activationSignature,
          error: activationError,
        },
        reconciliation: activationSignature
          ? {
              attempted: true,
              error: reconciliationError,
            }
          : undefined,
      },
      errors,
      lastSyncedAt: new Date().toISOString(),
    };
  }

  /**
   * Synchronize DB state with on-chain state for a campaign.
   */
  async reconcileCampaignState(campaignId: string): Promise<{success: boolean; error?: string}> {
    if (!this.anchorClient || !this.solanaIndexerSyncService) {
      return {success: false, error: 'Indexer or client not available'};
    }

    try {
      const campaign = await this.solanaCampaignRepository.findOne({
        where: {campaignId},
      });
      if (!campaign) {
        return {success: false, error: 'Campaign not found in DB'};
      }

      const onChainCampaign = await this.fetchOnChainCampaign(campaignId);
      const onChainState = this.mapOnChainState(onChainCampaign.state);

      if (campaign.state !== onChainState) {
        await this.solanaCampaignRepository.updateById(campaign.id, {
          state: onChainState,
          updatedAt: new Date(),
        });
      }

      // Also sync collateral deposits
      await this.syncCollateralDeposits(campaignId);

      return {success: true};
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : String(error);
      return {success: false, error: msg};
    }
  }

  // Private helpers

  private async fetchOnChainCampaign(campaignId: string): Promise<any> {
    if (!this.anchorClient) throw new Error('No anchor client');
    return this.anchorClient.fetchCampaign(campaignId);
  }

  private async fetchOnChainPlatform(): Promise<any> {
    if (!this.anchorClient) throw new Error('No anchor client');
    return this.anchorClient.fetchPlatform();
  }

  private async fetchVaultMint(campaignId: string): Promise<string> {
    if (!this.anchorClient) throw new Error('No anchor client');
    return this.anchorClient.fetchVaultMint(campaignId);
  }

  private async fetchProjectMint(projectId: string): Promise<string | null> {
    if (!this.anchorClient) throw new Error('No anchor client');
    return this.anchorClient.fetchProjectMint(projectId);
  }

  private mapOnChainState(state: any): SolanaCampaignState {
    // state is an enum object like { draft: {} } or { active: {} }
    const key = Object.keys(state)[0];
    const map: Record<string, SolanaCampaignState> = {
      draft: 'draft',
      collateralPending: 'collateral_pending',
      active: 'active',
      partialSuccess: 'partial_success',
      success: 'success',
      settlementPending: 'settlement_pending',
      settled: 'settled',
      failed: 'failed',
      cancelled: 'cancelled',
    };
    return map[key] ?? 'draft';
  }

  private async waitForState(campaignId: string, expectedState: SolanaCampaignState, timeoutMs: number): Promise<void> {
    if (!this.anchorClient) throw new Error('No anchor client');
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
      const onChain = await this.anchorClient.fetchCampaign(campaignId);
      const current = this.mapOnChainState(onChain.state);
      if (current === expectedState) {
        return;
      }
      if (['failed', 'cancelled', 'settled'].includes(current)) {
        throw new Error(`Campaign entered terminal state ${current} while waiting for ${expectedState}`);
      }
      await new Promise(r => setTimeout(r, 2000));
    }
    throw new Error(`Timeout waiting for campaign to reach ${expectedState}`);
  }

  private async executeDepositCollateralDirect(
    campaignId: string,
    amount: number,
    collateralMint: string,
  ): Promise<string> {
    if (!this.anchorClient) throw new Error('No anchor client');
    const {getAssociatedTokenAddressSync} = await import('@solana/spl-token');
    const backendWallet = this.anchorClient.getAuthority();
    if (!backendWallet) throw new Error('Backend wallet not available');
    const depositorAta = getAssociatedTokenAddressSync(new PublicKey(collateralMint), backendWallet);
    return this.anchorClient.depositCollateral(campaignId, amount, depositorAta.toBase58());
  }

  private async recordOrConfirmDeposit(
    campaignId: string,
    input: DepositCollateralInput,
    txSignature: string,
  ): Promise<void> {
    // Find or create deposit record
    const existingDeposits = await this.solanaCollateralRepository.find({
      where: {campaignId, status: 'pending'},
      order: ['createdAt DESC'],
    });

    if (existingDeposits.length > 0) {
      // Confirm existing pending deposit
      for (const dep of existingDeposits) {
        if (Number(dep.amount) === input.amount && dep.collateralMint === input.collateralMint) {
          await this.solanaCollateralRepository.updateById(dep.id, {
            status: 'confirmed',
            txSignature,
            updatedAt: new Date(),
          });
          return;
        }
      }
    }

    // Create confirmed deposit record
    const depositId = this.solanaPdaService!.deriveDeterministicId('collateral-deposit', [
      campaignId,
      input.depositor,
      String(input.amount),
      input.collateralMint,
    ]);

    await this.solanaCollateralRepository.create({
      depositId,
      campaignId,
      depositor: input.depositor,
      amount: input.amount,
      collateralMint: input.collateralMint,
      status: 'confirmed',
      txSignature,
      metadata: input.metadata ?? {},
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  }

  private async syncCollateralDeposits(campaignId: string): Promise<void> {
    // This would ideally use the indexer sync service
    // For now, we rely on the indexer to sync collateral
  }

  private async updateLaunchMetadata(campaignId: string, data: Record<string, unknown>): Promise<void> {
    const campaign = await this.solanaCampaignRepository.findOne({where: {campaignId}});
    if (!campaign) return;
    const currentMetadata = (campaign.metadata as Record<string, unknown>) ?? {};
    const currentLaunch = (currentMetadata.launch as Record<string, unknown>) ?? {};
    await this.solanaCampaignRepository.updateById(campaign.id, {
      metadata: {
        ...currentMetadata,
        launch: {
          ...currentLaunch,
          ...data,
        },
      },
      updatedAt: new Date(),
    });
  }

  private isMemeLaunchCampaign(campaign: SolanaCampaign | any): boolean {
    return isMemeCampaignMetadata(campaign?.metadata);
  }
}
