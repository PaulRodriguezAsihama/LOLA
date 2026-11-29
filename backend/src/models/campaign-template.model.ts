import {model, property} from '@loopback/repository';
import {TimeStamp} from './time-stamp.model';

@model({
  description: 'Campaign template registry for reusable campaign structures',
  settings: {
    forceId: false,
    allowExtendedOperators: true,
    indexes: {
      uniqueTemplateVersion: {
        keys: {
          templateId: 1,
          version: 1,
        },
        options: {unique: true},
      },
    },
  },
})
export class CampaignTemplate extends TimeStamp {
  @property({
    type: 'string',
    id: true,
    generated: true,
    useDefaultIdType: false,
    description: 'Campaign template record id',
    postgresql: {
      dataType: 'uuid',
    },
  })
  id: string;

  @property({
    type: 'string',
    required: true,
    description: 'Logical template identifier (e.g. equity_campaign, debt_campaign)',
    postgresql: {
      dataType: 'varchar',
      dataLength: 128,
    },
  })
  templateId: string;

  @property({
    type: 'number',
    required: true,
    description: 'Version number, auto-incremented per templateId',
    default: 1,
    postgresql: {
      dataType: 'int',
    },
  })
  version: number;

  @property({
    type: 'string',
    required: true,
    description: 'Human-readable template name',
    postgresql: {
      dataType: 'varchar',
      dataLength: 255,
    },
  })
  name: string;

  @property({
    type: 'string',
    description: 'Detailed description of the template purpose and structure',
    postgresql: {
      dataType: 'text',
    },
  })
  description?: string;

  @property({
    type: 'string',
    required: true,
    description: 'Campaign type category',
    jsonSchema: {
      enum: ['equity', 'debt', 'donation', 'reward', 'retirement'],
    },
    postgresql: {
      dataType: 'varchar',
      dataLength: 64,
    },
  })
  campaignType: string;

  @property({
    type: 'object',
    required: true,
    description: 'Template configuration as JSON defining default values and structure',
    postgresql: {
      dataType: 'jsonb',
    },
  })
  configuration: object;

  @property({
    type: 'object',
    description: 'Policy bindings mapping policy types to specific policy IDs',
    postgresql: {
      dataType: 'jsonb',
    },
  })
  policyBindings?: object;

  @property({
    type: 'object',
    description: 'Additional metadata for the template',
    postgresql: {
      dataType: 'jsonb',
    },
  })
  metadata?: object;

  @property({
    type: 'string',
    description: 'Template status',
    default: 'active',
    jsonSchema: {
      enum: ['active', 'deprecated'],
    },
    postgresql: {
      dataType: 'varchar',
      dataLength: 32,
    },
  })
  status: string;
}

export interface CampaignTemplateRelations {}
export type CampaignTemplateWithRelations = CampaignTemplate & CampaignTemplateRelations;
