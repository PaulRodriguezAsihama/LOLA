import {inject, BindingScope, injectable} from '@loopback/core';
import {repository} from '@loopback/repository';
import {PlatformRegistry} from '../models';
import {PlatformRegistryRepository} from '../repositories';
import {SolanaPermissionService, SOLANA_OPERATIONS} from './solana-permission.service';

export type InitializePlatformRegistryInput = {
  platformId?: string;
  governanceAuthority: string;
  operationsAuthority: string;
  treasuryAuthority: string;
  defaultTokenProgram?: string;
  defaultCollateralMint?: string;
  defaultSoftCapBps?: number;
  defaultHardCapBps?: number;
  defaultInvestmentMode?: 'public' | 'whitelist';
  defaultFailPolicy?: string;
  platformState?: 'active' | 'paused' | 'maintenance';
  policyVersion?: number;
};

export type UpdatePlatformDefaultsInput = {
  defaultTokenProgram?: string;
  defaultCollateralMint?: string;
  defaultSoftCapBps?: number;
  defaultHardCapBps?: number;
  defaultInvestmentMode?: 'public' | 'whitelist';
  defaultFailPolicy?: string;
  policyVersion?: number;
};

export type UpdatePlatformAuthoritiesInput = {
  governanceAuthority?: string;
  operationsAuthority?: string;
  treasuryAuthority?: string;
};

@injectable({scope: BindingScope.TRANSIENT})
export class PlatformRegistryService {
  constructor(
    @repository(PlatformRegistryRepository)
    private platformRegistryRepository: PlatformRegistryRepository,
    @inject('services.SolanaPermissionService')
    private solanaPermissionService: SolanaPermissionService,
  ) { }

  async getCurrent(): Promise<PlatformRegistry | null> {
    return this.platformRegistryRepository.findOne({
      order: ['createdAt DESC'],
    });
  }

  async initialize(
    input: InitializePlatformRegistryInput,
    callerRole?: string,
  ): Promise<PlatformRegistry> {
    // Check permissions if caller role is provided
    if (callerRole) {
      this.solanaPermissionService.assertRole(
        SOLANA_OPERATIONS.PLATFORM_INITIALIZE,
        callerRole,
      );
    }

    const existingRegistry = await this.getCurrent();

    // Re-initialization protection: if registry exists and caller is Governance, return it
    // If registry exists and caller tries to override, block it
    if (existingRegistry) {
      throw new Error(
        'Platform registry already exists. Re-initialization is not allowed. ' +
        'Use updateDefaults or updateAuthorities for mutations.',
      );
    }

    this.validateBps(input.defaultSoftCapBps ?? 8000, 'defaultSoftCapBps');
    this.validateBps(input.defaultHardCapBps ?? 10000, 'defaultHardCapBps');

    return this.platformRegistryRepository.create({
      platformId: input.platformId ?? 'cattle-token-platform',
      governanceAuthority: input.governanceAuthority,
      operationsAuthority: input.operationsAuthority,
      treasuryAuthority: input.treasuryAuthority,
      defaultTokenProgram: input.defaultTokenProgram ?? 'token-2022',
      defaultCollateralMint: input.defaultCollateralMint ?? 'usdt',
      defaultSoftCapBps: input.defaultSoftCapBps ?? 8000,
      defaultHardCapBps: input.defaultHardCapBps ?? 10000,
      defaultInvestmentMode: input.defaultInvestmentMode ?? 'public',
      defaultFailPolicy: input.defaultFailPolicy ?? 'refund',
      platformState: input.platformState ?? 'active',
      policyVersion: input.policyVersion ?? 1,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  }

  /**
   * Update platform defaults (soft cap, hard cap, fail policy, etc.).
   * Only Governance authority can change defaults.
   * Changes do NOT affect already-created campaigns (non-retroactive).
   */
  async updateDefaults(
    input: UpdatePlatformDefaultsInput,
    callerRole?: string,
  ): Promise<PlatformRegistry> {
    if (callerRole) {
      this.solanaPermissionService.assertRole(
        SOLANA_OPERATIONS.PLATFORM_UPDATE_DEFAULTS,
        callerRole,
      );
    }

    const registry = await this.solanaPermissionService.assertPlatformActive();

    if (!registry) {
      throw new Error('Platform registry not initialized. Call initialize first.');
    }

    if (input.defaultSoftCapBps != null) {
      this.validateBps(input.defaultSoftCapBps, 'defaultSoftCapBps');
    }
    if (input.defaultHardCapBps != null) {
      this.validateBps(input.defaultHardCapBps, 'defaultHardCapBps');
    }

    const updated = await this.platformRegistryRepository.updateById(registry.id, {
      ...(input.defaultTokenProgram != null && {defaultTokenProgram: input.defaultTokenProgram}),
      ...(input.defaultCollateralMint != null && {defaultCollateralMint: input.defaultCollateralMint}),
      ...(input.defaultSoftCapBps != null && {defaultSoftCapBps: input.defaultSoftCapBps}),
      ...(input.defaultHardCapBps != null && {defaultHardCapBps: input.defaultHardCapBps}),
      ...(input.defaultInvestmentMode != null && {defaultInvestmentMode: input.defaultInvestmentMode}),
      ...(input.defaultFailPolicy != null && {defaultFailPolicy: input.defaultFailPolicy}),
      ...(input.policyVersion != null && {policyVersion: input.policyVersion}),
      updatedAt: new Date(),
    });

    return this.platformRegistryRepository.findById(registry.id);
  }

  /**
   * Update platform authorities (governance, operations, treasury).
   * Only current Governance authority can change authorities.
   */
  async updateAuthorities(
    input: UpdatePlatformAuthoritiesInput,
    callerRole?: string,
  ): Promise<PlatformRegistry> {
    if (callerRole) {
      this.solanaPermissionService.assertRole(
        SOLANA_OPERATIONS.PLATFORM_UPDATE_AUTHORITIES,
        callerRole,
      );
    }

    const registry = await this.solanaPermissionService.assertPlatformActive();

    if (!registry) {
      throw new Error('Platform registry not initialized. Call initialize first.');
    }

    await this.platformRegistryRepository.updateById(registry.id, {
      ...(input.governanceAuthority != null && {governanceAuthority: input.governanceAuthority}),
      ...(input.operationsAuthority != null && {operationsAuthority: input.operationsAuthority}),
      ...(input.treasuryAuthority != null && {treasuryAuthority: input.treasuryAuthority}),
      updatedAt: new Date(),
    });

    return this.platformRegistryRepository.findById(registry.id);
  }

  /**
   * Set the platform state (active, paused, maintenance).
   * Only Governance authority can change platform state.
   * When paused, only emergency operations are allowed.
   */
  async setPlatformState(
    newState: 'active' | 'paused' | 'maintenance',
    callerRole?: string,
  ): Promise<PlatformRegistry> {
    if (callerRole) {
      this.solanaPermissionService.assertRole(
        SOLANA_OPERATIONS.PLATFORM_SET_STATE,
        callerRole,
      );
    }

    const registry = await this.getCurrent();

    if (!registry) {
      throw new Error('Platform registry not initialized. Call initialize first.');
    }

    await this.platformRegistryRepository.updateById(registry.id, {
      platformState: newState,
      updatedAt: new Date(),
    });

    return this.platformRegistryRepository.findById(registry.id);
  }

  private validateBps(value: number, field: string) {
    if (value < 0 || value > 10000) {
      throw new Error(`${field} must be between 0 and 10000`);
    }
  }
}
