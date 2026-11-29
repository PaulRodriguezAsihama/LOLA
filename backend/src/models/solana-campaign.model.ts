import {model, property} from '@loopback/repository';
import {TimeStamp} from './time-stamp.model';

// Canonical campaign state machine — MUST match CampaignState in
// programs/cattle_platform/src/state.rs. The on-chain program is the source of truth;
// this enum is the mirror kept in sync by the indexer.
export const SOLANA_CAMPAIGN_STATES = [
  'draft',
  'collateral_pending',
  'active',
  'partial_success',
  'success',
  'settlement_pending',
  'settled',
  'failed',
  'cancelled',
] as const;
export type SolanaCampaignState = typeof SOLANA_CAMPAIGN_STATES[number];

@model({
  description: 'Solana campaign linked to a Solana project using campaign templates for reusable funding cycles',
  settings: {
    forceId: false,
    allowExtendedOperators: true,
    indexes: {
      uniqueCampaignId: {keys: {campaignId: 1}, options: {unique: true}},
    },
    // Declared here (not only in SQL) so LoopBack's autoupdate keeps it: it drops
    // FKs and indexes that the models do not declare.
    foreignKeys: {
      project: {
        name: 'solanacampaign_projectid_fkey',
        entity: 'SolanaProject',
        entityKey: 'projectid',
        foreignKey: 'projectid',
      },
    },
  },
})
export class SolanaCampaign extends TimeStamp {
  @property({
    type: 'string',
    id: true,
    generated: true,
    useDefaultIdType: false,
    postgresql: {dataType: 'uuid'},
  })
  id: string;

  @property({
    type: 'string',
    required: true,
    postgresql: {dataType: 'varchar', dataLength: 128},
    description: 'Deterministic campaign identifier derived from SolanaPdaService',
  })
  campaignId: string;

  @property({
    type: 'string',
    required: true,
    postgresql: {dataType: 'varchar', dataLength: 128},
    description: 'Reference to the parent Solana project (projectId)',
  })
  projectId: string;

  @property({
    type: 'string',
    required: true,
    postgresql: {dataType: 'varchar', dataLength: 128},
    description: 'Reference to the campaign template (templateId)',
  })
  templateId: string;

  @property({
    type: 'string',
    required: true,
    postgresql: {dataType: 'varchar', dataLength: 255},
    description: 'Campaign name',
  })
  name: string;

  @property({
    type: 'string',
    postgresql: {dataType: 'text'},
    description: 'Detailed description of the campaign',
  })
  description?: string;

  @property({
    type: 'number',
    required: true,
    postgresql: {dataType: 'bigint'},
    description: 'Funding goal in smallest token units',
  })
  fundingGoal: number;

  @property({
    type: 'number',
    postgresql: {dataType: 'bigint'},
    description: 'Minimum funding goal to consider the campaign successful',
  })
  minFundingGoal?: number;

  @property({
    type: 'date',
    required: true,
    description: 'Campaign start date',
  })
  startDate: Date;

  @property({
    type: 'date',
    required: true,
    description: 'Campaign end date',
  })
  endDate: Date;

  @property({
    type: 'string',
    required: true,
    default: 'draft',
    jsonSchema: {enum: [...SOLANA_CAMPAIGN_STATES]},
    postgresql: {dataType: 'varchar', dataLength: 32},
    description: 'Current state of the Solana campaign',
  })
  state: string;

  @property({
    type: 'string',
    required: true,
    postgresql: {dataType: 'varchar', dataLength: 128},
    description: 'Solana PDA address of the campaign account',
  })
  campaignPda: string;

  @property({
    type: 'string',
    required: true,
    postgresql: {dataType: 'varchar', dataLength: 128},
    description: 'Solana PDA address of the campaign vault',
  })
  vaultPda: string;

  @property({
    type: 'string',
    required: true,
    postgresql: {dataType: 'varchar', dataLength: 128},
    description: 'Authority wallet address that controls the campaign',
  })
  authority: string;

  @property({
    type: 'string',
    required: true,
    postgresql: {dataType: 'varchar', dataLength: 128},
    description: 'Reference to the platform registry (platformId)',
  })
  platformId: string;

  @property({
    type: 'object',
    postgresql: {dataType: 'jsonb'},
    description: 'Additional campaign metadata (terms, documents, attributes)',
  })
  metadata?: object;

  @property({
    type: 'boolean',
    postgresql: {dataType: 'boolean', columnName: 'istest'},
    description: 'Indicates if this is an E2E/test campaign (default: false)',
    default: false,
  })
  isTest: boolean;

  constructor(data?: Partial<SolanaCampaign>) {
    super(data);
  }
}

export interface SolanaCampaignRelations {
  // No relations defined yet
}

export type SolanaCampaignWithRelations = SolanaCampaign & SolanaCampaignRelations;
