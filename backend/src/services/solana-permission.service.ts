import {inject, BindingScope, injectable} from '@loopback/core';
import {HttpErrors} from '@loopback/rest';
import {PlatformRegistry} from '../models';
import {PlatformRegistryRepository} from '../repositories';
import {repository} from '@loopback/repository';

/**
 * Operation categories for Solana permission checks.
 * Each maps to one or more required authorities/roles.
 */
export const SOLANA_OPERATIONS = {
  // Platform-level governance operations
  PLATFORM_INITIALIZE: 'platform:initialize',
  PLATFORM_UPDATE_AUTHORITIES: 'platform:update_authorities',
  PLATFORM_UPDATE_DEFAULTS: 'platform:update_defaults',
  PLATFORM_SET_STATE: 'platform:set_state',
  PLATFORM_REGISTER_TEMPLATE: 'platform:register_template',
  PLATFORM_DEPRECATE_TEMPLATE: 'platform:deprecate_template',

  // Policy operations
  POLICY_CREATE: 'policy:create',
  POLICY_VERSION: 'policy:version',
  POLICY_ACTIVATE: 'policy:activate',
  POLICY_DEPRECATE: 'policy:deprecate',
  POLICY_BIND: 'policy:bind',

  // Project operations
  PROJECT_CREATE: 'project:create',
  PROJECT_UPDATE_METADATA: 'project:update_metadata',
  PROJECT_CONFIGURE_TOKEN: 'project:configure_token',
  PROJECT_PAUSE: 'project:pause',
  PROJECT_RESUME: 'project:resume',
  PROJECT_CLOSE: 'project:close',

  // Campaign operations
  CAMPAIGN_CREATE: 'campaign:create',
  CAMPAIGN_ACTIVATE: 'campaign:activate',
  CAMPAIGN_DEPOSIT_COLLATERAL: 'campaign:deposit_collateral',
  CAMPAIGN_INVEST: 'campaign:invest',
  CAMPAIGN_CLOSE: 'campaign:close',
  CAMPAIGN_SETTLE: 'campaign:settle',
  CAMPAIGN_CANCEL: 'campaign:cancel',

  // Investor operations
  INVESTOR_CLAIM_RETURN: 'investor:claim_return',
  INVESTOR_REDEEM: 'investor:redeem',
  INVESTOR_EMERGENCY_WITHDRAW: 'investor:emergency_withdraw',

  // State transitions
  STATE_TRANSITION_CAMPAIGN: 'state:transition_campaign',
  STATE_TRANSITION_PROJECT: 'state:transition_project',
  STATE_TRANSITION_COLLATERAL: 'state:transition_collateral',
  STATE_TRANSITION_INVESTMENT: 'state:transition_investment',
} as const;

export type SolanaOperation = typeof SOLANA_OPERATIONS[keyof typeof SOLANA_OPERATIONS];

/**
 * Operation role requirements.
 * Maps each operation to the LoopBack roles (UserRole) that can perform it.
 */
const OPERATION_ROLE_MAP: Record<SolanaOperation, string[]> = {
  // Platform: only SUPER (acts as Governance)
  [SOLANA_OPERATIONS.PLATFORM_INITIALIZE]: ['SUPER'],
  [SOLANA_OPERATIONS.PLATFORM_UPDATE_AUTHORITIES]: ['SUPER'],
  [SOLANA_OPERATIONS.PLATFORM_UPDATE_DEFAULTS]: ['SUPER'],
  [SOLANA_OPERATIONS.PLATFORM_SET_STATE]: ['SUPER'],
  [SOLANA_OPERATIONS.PLATFORM_REGISTER_TEMPLATE]: ['SUPER', 'ADM'],
  [SOLANA_OPERATIONS.PLATFORM_DEPRECATE_TEMPLATE]: ['SUPER'],

  // Policy: SUPER only (Governance)
  [SOLANA_OPERATIONS.POLICY_CREATE]: ['SUPER'],
  [SOLANA_OPERATIONS.POLICY_VERSION]: ['SUPER'],
  [SOLANA_OPERATIONS.POLICY_ACTIVATE]: ['SUPER'],
  [SOLANA_OPERATIONS.POLICY_DEPRECATE]: ['SUPER'],
  [SOLANA_OPERATIONS.POLICY_BIND]: ['SUPER'],

  // Project: ADM or SUPER (Operations)
  [SOLANA_OPERATIONS.PROJECT_CREATE]: ['ADM', 'SUPER'],
  [SOLANA_OPERATIONS.PROJECT_UPDATE_METADATA]: ['ADM', 'SUPER'],
  [SOLANA_OPERATIONS.PROJECT_CONFIGURE_TOKEN]: ['ADM', 'SUPER'],
  [SOLANA_OPERATIONS.PROJECT_PAUSE]: ['ADM', 'SUPER'],
  [SOLANA_OPERATIONS.PROJECT_RESUME]: ['SUPER', 'ADM'],
  [SOLANA_OPERATIONS.PROJECT_CLOSE]: ['ADM', 'SUPER'],

  // Campaign: ADM or SUPER (Operations)
  [SOLANA_OPERATIONS.CAMPAIGN_CREATE]: ['ADM', 'SUPER'],
  [SOLANA_OPERATIONS.CAMPAIGN_ACTIVATE]: ['ADM', 'SUPER'],
  [SOLANA_OPERATIONS.CAMPAIGN_DEPOSIT_COLLATERAL]: ['ADM', 'SUPER'],
  [SOLANA_OPERATIONS.CAMPAIGN_INVEST]: ['USER', 'ADM', 'SUPER'],
  [SOLANA_OPERATIONS.CAMPAIGN_CLOSE]: ['ADM', 'SUPER'],
  [SOLANA_OPERATIONS.CAMPAIGN_SETTLE]: ['ADM', 'SUPER'],
  [SOLANA_OPERATIONS.CAMPAIGN_CANCEL]: ['SUPER', 'ADM'],

  // Investor
  [SOLANA_OPERATIONS.INVESTOR_CLAIM_RETURN]: ['USER', 'ADM', 'SUPER'],
  [SOLANA_OPERATIONS.INVESTOR_REDEEM]: ['USER', 'ADM', 'SUPER'],
  [SOLANA_OPERATIONS.INVESTOR_EMERGENCY_WITHDRAW]: ['SUPER', 'ADM'],

  // State transitions
  [SOLANA_OPERATIONS.STATE_TRANSITION_CAMPAIGN]: ['ADM', 'SUPER'],
  [SOLANA_OPERATIONS.STATE_TRANSITION_PROJECT]: ['ADM', 'SUPER'],
  [SOLANA_OPERATIONS.STATE_TRANSITION_COLLATERAL]: ['ADM', 'SUPER'],
  [SOLANA_OPERATIONS.STATE_TRANSITION_INVESTMENT]: ['ADM', 'SUPER'],
};

/**
 * SolanaPermissionService
 *
 * Centralized permission and authorization validation for the Solana platform.
 * Provides:
 * 1. Operation-to-role mapping based on the platform permission matrix.
 * 2. Platform state guard (blocks mutations when platform is paused/maintenance).
 * 3. Authority validation against PlatformRegistry (governance/operations/treasury).
 * 4. Wallet signature verification helper.
 *
 * Every mutating operation in Solana services should call through this service
 * before executing business logic.
 */
@injectable({scope: BindingScope.TRANSIENT})
export class SolanaPermissionService {
  constructor(
    @repository(PlatformRegistryRepository)
    private platformRegistryRepository: PlatformRegistryRepository,
  ) {}

  /**
   * Assert that the caller's role is allowed to perform the given operation.
   * Throws HttpErrors.Forbidden if the role is not authorized.
   */
  assertRole(
    operation: SolanaOperation,
    callerRole: string,
  ): void {
    const allowedRoles = OPERATION_ROLE_MAP[operation];

    if (!allowedRoles) {
      throw new HttpErrors.InternalServerError(
        `Operation "${operation}" has no role mapping defined. Cannot authorize.`,
      );
    }

    if (!allowedRoles.includes(callerRole)) {
      throw new HttpErrors.Forbidden(
        `Role "${callerRole}" is not authorized to perform "${operation}". ` +
        `Required roles: ${allowedRoles.join(', ')}`,
      );
    }
  }

  /**
   * Assert that the platform is in an active state.
   * Throws HttpErrors.FailedDependency if platform is paused or in maintenance.
   * Skips check if no registry exists yet (pre-initialization).
   */
  async assertPlatformActive(): Promise<PlatformRegistry | null> {
    const registry = await this.platformRegistryRepository.findOne({
      order: ['createdAt DESC'],
    });

    if (!registry) {
      // No registry yet — allow operation (e.g., initialization)
      return null;
    }

    if (registry.platformState === 'paused') {
      throw new HttpErrors.FailedDependency(
        'Platform is paused. Only emergency operations are allowed.',
      );
    }

    if (registry.platformState === 'maintenance') {
      throw new HttpErrors.FailedDependency(
        'Platform is under maintenance. Please try again later.',
      );
    }

    return registry;
  }

  /**
   * Assert that the caller wallet matches the governance authority
   * registered in PlatformRegistry. Used for critical governance operations.
   */
  async assertGovernanceAuthority(callerWallet: string): Promise<void> {
    const registry = await this.assertPlatformActive();

    if (!registry) {
      throw new HttpErrors.FailedDependency(
        'Platform registry not initialized. Cannot verify governance authority.',
      );
    }

    if (registry.governanceAuthority !== callerWallet) {
      throw new HttpErrors.Forbidden(
        `Caller wallet "${callerWallet}" is not the registered governance authority. ` +
        `Expected: "${registry.governanceAuthority}"`,
      );
    }
  }

  /**
   * Assert that the caller wallet matches the operations authority
   * registered in PlatformRegistry. Used for project/campaign operations.
   */
  async assertOperationsAuthority(callerWallet: string): Promise<void> {
    const registry = await this.assertPlatformActive();

    if (!registry) {
      throw new HttpErrors.FailedDependency(
        'Platform registry not initialized. Cannot verify operations authority.',
      );
    }

    if (registry.operationsAuthority !== callerWallet) {
      throw new HttpErrors.Forbidden(
        `Caller wallet "${callerWallet}" is not the registered operations authority. ` +
        `Expected: "${registry.operationsAuthority}"`,
      );
    }
  }

  /**
   * Assert that the caller wallet matches the treasury authority
   * registered in PlatformRegistry. Used for collateral/settlement operations.
   */
  async assertTreasuryAuthority(callerWallet: string): Promise<void> {
    const registry = await this.assertPlatformActive();

    if (!registry) {
      throw new HttpErrors.FailedDependency(
        'Platform registry not initialized. Cannot verify treasury authority.',
      );
    }

    if (registry.treasuryAuthority !== callerWallet) {
      throw new HttpErrors.Forbidden(
        `Caller wallet "${callerWallet}" is not the registered treasury authority. ` +
        `Expected: "${registry.treasuryAuthority}"`,
      );
    }
  }

  /**
   * Validate that the platform is not paused and the caller has the required role.
   * Convenience wrapper for common controller-level checks.
   */
  async assertCanOperate(
    operation: SolanaOperation,
    callerRole: string,
  ): Promise<void> {
    this.assertRole(operation, callerRole);

    // Only check platform state for mutating (non-read) operations
    const readOperations: SolanaOperation[] = [
      SOLANA_OPERATIONS.INVESTOR_CLAIM_RETURN,
      SOLANA_OPERATIONS.INVESTOR_REDEEM,
    ];

    if (!readOperations.includes(operation)) {
      await this.assertPlatformActive();
    }
  }

  /**
   * Validate a Solana wallet address format (base58, 32-44 chars).
   * This is a basic sanity check, not a cryptographic verification.
   */
  validateWalletAddress(wallet: string): asserts wallet is string {
    if (!wallet?.trim()) {
      throw new HttpErrors.BadRequest('Wallet address is required');
    }

    const cleaned = wallet.trim();

    // Solana addresses are base58-encoded, typically 32-44 characters
    if (cleaned.length < 32 || cleaned.length > 44) {
      throw new HttpErrors.BadRequest(
        `Invalid wallet address length: ${cleaned.length}. Expected 32-44 characters.`,
      );
    }

    // Base58 regex: alphanumeric excluding 0, O, I, l
    if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(cleaned)) {
      throw new HttpErrors.BadRequest(
        'Invalid wallet address format. Expected a valid base58 Solana address.',
      );
    }
  }

  /**
   * Verify that the provided wallet address matches the expected authority
   * for a given operation type.
   */
  async assertWalletAuthority(
    operation: SolanaOperation,
    callerWallet: string,
  ): Promise<void> {
    this.validateWalletAddress(callerWallet);

    const governanceOps: SolanaOperation[] = [
      SOLANA_OPERATIONS.PLATFORM_INITIALIZE,
      SOLANA_OPERATIONS.PLATFORM_UPDATE_AUTHORITIES,
      SOLANA_OPERATIONS.PLATFORM_UPDATE_DEFAULTS,
      SOLANA_OPERATIONS.PLATFORM_SET_STATE,
      SOLANA_OPERATIONS.POLICY_CREATE,
      SOLANA_OPERATIONS.POLICY_VERSION,
      SOLANA_OPERATIONS.POLICY_ACTIVATE,
      SOLANA_OPERATIONS.POLICY_DEPRECATE,
      SOLANA_OPERATIONS.POLICY_BIND,
    ];

    const treasuryOps: SolanaOperation[] = [
      SOLANA_OPERATIONS.CAMPAIGN_DEPOSIT_COLLATERAL,
      SOLANA_OPERATIONS.CAMPAIGN_SETTLE,
    ];

    if (governanceOps.includes(operation)) {
      await this.assertGovernanceAuthority(callerWallet);
    } else if (treasuryOps.includes(operation)) {
      await this.assertTreasuryAuthority(callerWallet);
    } else {
      // For operations (project/campaign create, close, cancel, etc.) check ops authority
      await this.assertOperationsAuthority(callerWallet);
    }
  }
}
