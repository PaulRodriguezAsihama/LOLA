import {model, property} from '@loopback/repository';
import {TimeStamp} from './time-stamp.model';

@model({
  description: 'Versioned policy registry for campaign rules managed by configuration',
  settings: {
    forceId: false,
    allowExtendedOperators: true,
    indexes: {
      uniquePolicyVersion: {
        keys: {
          policyId: 1,
          version: 1,
        },
        options: {unique: true},
      },
    },
  },
})
export class PolicyRegistry extends TimeStamp {
  @property({
    type: 'string',
    id: true,
    generated: true,
    useDefaultIdType: false,
    description: 'Policy registry record id',
    postgresql: {
      dataType: 'uuid',
    },
  })
  id: string;

  @property({
    type: 'string',
    required: true,
    description: 'Logical policy identifier (e.g. funding_policy, collateral_policy)',
    postgresql: {
      dataType: 'varchar',
      dataLength: 128,
    },
  })
  policyId: string;

  @property({
    type: 'number',
    required: true,
    description: 'Version number, auto-incremented per policyId',
    default: 1,
    postgresql: {
      dataType: 'int',
    },
  })
  version: number;

  @property({
    type: 'string',
    required: true,
    description: 'Human-readable policy name',
    postgresql: {
      dataType: 'varchar',
      dataLength: 255,
    },
  })
  name: string;

  @property({
    type: 'string',
    description: 'Detailed description of the policy purpose and rules',
    postgresql: {
      dataType: 'text',
    },
  })
  description?: string;

  @property({
    type: 'string',
    required: true,
    description: 'Policy type category',
    jsonSchema: {
      enum: ['funding', 'collateral', 'fail', 'return', 'access', 'closure'],
    },
    postgresql: {
      dataType: 'varchar',
      dataLength: 64,
    },
  })
  policyType: string;

  @property({
    type: 'object',
    required: true,
    description: 'Policy rules as JSON configuration',
    postgresql: {
      dataType: 'jsonb',
    },
  })
  rules: object;

  @property({
    type: 'string',
    description: 'Current status of this policy version',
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

export interface PolicyRegistryRelations {
  // describe navigational properties here
}

export type PolicyRegistryWithRelations = PolicyRegistry & PolicyRegistryRelations;
