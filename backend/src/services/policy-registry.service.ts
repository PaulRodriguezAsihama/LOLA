import {inject, BindingScope, injectable} from '@loopback/core';
import {repository} from '@loopback/repository';
import {PolicyRegistry} from '../models';
import {PolicyRegistryRepository} from '../repositories';
import {SolanaPermissionService, SOLANA_OPERATIONS} from './solana-permission.service';

const VALID_POLICY_TYPES = ['funding', 'collateral', 'fail', 'return', 'access', 'closure'] as const;

export type PolicyType = typeof VALID_POLICY_TYPES[number];

export type CreatePolicyInput = {
  policyId: string;
  name: string;
  description?: string;
  policyType: PolicyType;
  rules: object;
};

export type CreatePolicyVersionInput = {
  name?: string;
  description?: string;
  rules: object;
};

@injectable({scope: BindingScope.TRANSIENT})
export class PolicyRegistryService {
  constructor(
    @repository(PolicyRegistryRepository)
    private policyRegistryRepository: PolicyRegistryRepository,
    @inject('services.SolanaPermissionService')
    private solanaPermissionService: SolanaPermissionService,
  ) { }

  async create(
    input: CreatePolicyInput,
    callerRole?: string,
  ): Promise<PolicyRegistry> {
    this.validatePolicyType(input.policyType);

    // Check permissions
    if (callerRole) {
      this.solanaPermissionService.assertRole(
        SOLANA_OPERATIONS.POLICY_CREATE,
        callerRole,
      );
    }

    // Check platform is active
    await this.solanaPermissionService.assertPlatformActive();

    const existing = await this.policyRegistryRepository.findOne({
      where: {policyId: input.policyId},
      order: ['version DESC'],
    });

    if (existing) {
      throw new Error(`Policy with id "${input.policyId}" already exists. Use createVersion to add a new version.`);
    }

    return this.policyRegistryRepository.create({
      policyId: input.policyId,
      version: 1,
      name: input.name,
      description: input.description,
      policyType: input.policyType,
      rules: input.rules,
      status: 'active',
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  }

  async createVersion(
    policyId: string,
    input: CreatePolicyVersionInput,
    callerRole?: string,
  ): Promise<PolicyRegistry> {
    // Check permissions
    if (callerRole) {
      this.solanaPermissionService.assertRole(
        SOLANA_OPERATIONS.POLICY_VERSION,
        callerRole,
      );
    }

    // Check platform is active
    await this.solanaPermissionService.assertPlatformActive();

    const latest = await this.policyRegistryRepository.findOne({
      where: {policyId},
      order: ['version DESC'],
    });

    if (!latest) {
      throw new Error(`Policy "${policyId}" not found. Create the first version first.`);
    }

    const newVersion = await this.policyRegistryRepository.create({
      policyId,
      version: latest.version + 1,
      name: input.name ?? latest.name,
      description: input.description ?? latest.description,
      policyType: latest.policyType,
      rules: input.rules,
      status: 'active',
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    return newVersion;
  }

  async getLatest(policyId: string): Promise<PolicyRegistry | null> {
    return this.policyRegistryRepository.findOne({
      where: {policyId},
      order: ['version DESC'],
    });
  }

  async getVersion(policyId: string, version: number): Promise<PolicyRegistry | null> {
    return this.policyRegistryRepository.findOne({
      where: {policyId, version},
    });
  }

  async listAll(): Promise<PolicyRegistry[]> {
    return this.policyRegistryRepository.find({
      order: ['policyType ASC', 'version DESC'],
    });
  }

  async listLatestPerType(): Promise<PolicyRegistry[]> {
    const all = await this.policyRegistryRepository.find({
      order: ['version DESC'],
    });

    const latestMap = new Map<string, PolicyRegistry>();
    for (const policy of all) {
      if (!latestMap.has(policy.policyId)) {
        latestMap.set(policy.policyId, policy);
      }
    }

    return Array.from(latestMap.values()).sort((a, b) => a.policyType.localeCompare(b.policyType));
  }

  async deprecate(
    policyId: string,
    version: number,
    callerRole?: string,
  ): Promise<void> {
    if (callerRole) {
      this.solanaPermissionService.assertRole(
        SOLANA_OPERATIONS.POLICY_DEPRECATE,
        callerRole,
      );
    }

    await this.solanaPermissionService.assertPlatformActive();

    const policy = await this.policyRegistryRepository.findOne({
      where: {policyId, version},
    });

    if (!policy) {
      throw new Error(`Policy "${policyId}" version ${version} not found.`);
    }

    if (policy.status === 'deprecated') {
      throw new Error(`Policy "${policyId}" version ${version} is already deprecated.`);
    }

    // Do not allow deprecating the last active version of a policy
    const activeVersions = await this.policyRegistryRepository.find({
      where: {policyId, status: 'active'},
    });

    if (activeVersions.length <= 1 && policy.status === 'active') {
      throw new Error(
        `Cannot deprecate the last active version of policy "${policyId}". ` +
        `Create a new version first before deprecating this one.`,
      );
    }

    await this.policyRegistryRepository.updateById(policy.id, {
      status: 'deprecated',
      updatedAt: new Date(),
    });
  }

  private validatePolicyType(policyType: string): asserts policyType is PolicyType {
    if (!VALID_POLICY_TYPES.includes(policyType as PolicyType)) {
      throw new Error(`Invalid policy type "${policyType}". Valid types: ${VALID_POLICY_TYPES.join(', ')}`);
    }
  }
}
