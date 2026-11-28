import {inject, BindingScope, injectable} from '@loopback/core';
import {repository} from '@loopback/repository';
import {CampaignTemplate} from '../models';
import {CampaignTemplateRepository} from '../repositories';
import {SolanaPermissionService, SOLANA_OPERATIONS} from './solana-permission.service';

const VALID_CAMPAIGN_TYPES = ['equity', 'debt', 'donation', 'reward', 'retirement'] as const;

export type CampaignType = typeof VALID_CAMPAIGN_TYPES[number];

export type CreateCampaignTemplateInput = {
  templateId: string;
  name: string;
  description?: string;
  campaignType: CampaignType;
  configuration: object;
  policyBindings?: object;
  metadata?: object;
};

export type CreateCampaignTemplateVersionInput = {
  name?: string;
  description?: string;
  configuration: object;
  policyBindings?: object;
  metadata?: object;
};

@injectable({scope: BindingScope.TRANSIENT})
export class CampaignTemplateService {
  constructor(
    @repository(CampaignTemplateRepository)
    private campaignTemplateRepository: CampaignTemplateRepository,
    @inject('services.SolanaPermissionService')
    private solanaPermissionService: SolanaPermissionService,
  ) {}

  async create(
    input: CreateCampaignTemplateInput,
    callerRole?: string,
  ): Promise<CampaignTemplate> {
    this.validateCampaignType(input.campaignType);

    // Check permissions
    if (callerRole) {
      this.solanaPermissionService.assertRole(
        SOLANA_OPERATIONS.PLATFORM_REGISTER_TEMPLATE,
        callerRole,
      );
    }

    // Check platform is active
    await this.solanaPermissionService.assertPlatformActive();

    const existing = await this.campaignTemplateRepository.findOne({
      where: {templateId: input.templateId},
      order: ['version DESC'],
    });

    if (existing) {
      throw new Error(
        `Campaign template with id "${input.templateId}" already exists. Use createVersion to add a new version.`,
      );
    }

    return this.campaignTemplateRepository.create({
      templateId: input.templateId,
      version: 1,
      name: input.name,
      description: input.description,
      campaignType: input.campaignType,
      configuration: input.configuration,
      policyBindings: input.policyBindings,
      metadata: input.metadata,
      status: 'active',
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  }

  async createVersion(
    templateId: string,
    input: CreateCampaignTemplateVersionInput,
    callerRole?: string,
  ): Promise<CampaignTemplate> {
    // Check permissions
    if (callerRole) {
      this.solanaPermissionService.assertRole(
        SOLANA_OPERATIONS.PLATFORM_REGISTER_TEMPLATE,
        callerRole,
      );
    }

    // Check platform is active
    await this.solanaPermissionService.assertPlatformActive();

    const latest = await this.campaignTemplateRepository.findOne({
      where: {templateId},
      order: ['version DESC'],
    });

    if (!latest) {
      throw new Error(
        `Campaign template "${templateId}" not found. Create the first version first.`,
      );
    }

    return this.campaignTemplateRepository.create({
      templateId,
      version: latest.version + 1,
      name: input.name ?? latest.name,
      description: input.description ?? latest.description,
      campaignType: latest.campaignType,
      configuration: input.configuration,
      policyBindings: input.policyBindings ?? latest.policyBindings,
      metadata: input.metadata ?? latest.metadata,
      status: 'active',
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  }

  async getLatest(templateId: string): Promise<CampaignTemplate | null> {
    return this.campaignTemplateRepository.findOne({
      where: {templateId},
      order: ['version DESC'],
    });
  }

  async getVersion(
    templateId: string,
    version: number,
  ): Promise<CampaignTemplate | null> {
    return this.campaignTemplateRepository.findOne({
      where: {templateId, version},
    });
  }

  async listAll(): Promise<CampaignTemplate[]> {
    return this.campaignTemplateRepository.find({
      order: ['templateId ASC', 'version DESC'],
    });
  }

  async listLatest(): Promise<CampaignTemplate[]> {
    const all = await this.campaignTemplateRepository.find({
      order: ['version DESC'],
    });

    const latestMap = new Map<string, CampaignTemplate>();
    for (const template of all) {
      if (!latestMap.has(template.templateId)) {
        latestMap.set(template.templateId, template);
      }
    }

    return Array.from(latestMap.values()).sort((a, b) =>
      a.templateId.localeCompare(b.templateId),
    );
  }

  async deprecate(
    templateId: string,
    version: number,
    callerRole?: string,
  ): Promise<void> {
    if (callerRole) {
      this.solanaPermissionService.assertRole(
        SOLANA_OPERATIONS.PLATFORM_DEPRECATE_TEMPLATE,
        callerRole,
      );
    }

    await this.solanaPermissionService.assertPlatformActive();

    const template = await this.campaignTemplateRepository.findOne({
      where: {templateId, version},
    });

    if (!template) {
      throw new Error(
        `Campaign template "${templateId}" version ${version} not found.`,
      );
    }

    if (template.status === 'deprecated') {
      throw new Error(
        `Campaign template "${templateId}" version ${version} is already deprecated.`,
      );
    }

    await this.campaignTemplateRepository.updateById(template.id, {
      status: 'deprecated',
      updatedAt: new Date(),
    });
  }

  private validateCampaignType(
    campaignType: string,
  ): asserts campaignType is CampaignType {
    if (!VALID_CAMPAIGN_TYPES.includes(campaignType as CampaignType)) {
      throw new Error(
        `Invalid campaign type "${campaignType}". Valid types: ${VALID_CAMPAIGN_TYPES.join(', ')}`,
      );
    }
  }
}
