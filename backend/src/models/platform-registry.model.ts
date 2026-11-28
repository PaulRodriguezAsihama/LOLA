import {model, property} from '@loopback/repository';
import {TimeStamp} from './time-stamp.model';

@model({
  description: 'Global platform configuration for Solana multi-project defaults',
  settings: {
    forceId: false,
    allowExtendedOperators: true,
  },
})
export class PlatformRegistry extends TimeStamp {
  @property({
    type: 'string',
    id: true,
    generated: true,
    useDefaultIdType: false,
    description: 'Platform registry record id',
    postgresql: {
      dataType: 'uuid',
    },
  })
  id: string;

  @property({
    type: 'string',
    required: true,
    description: 'Logical platform identifier',
    postgresql: {
      dataType: 'varchar',
      dataLength: 64,
    },
  })
  platformId: string;

  @property({
    type: 'string',
    required: true,
    description: 'Governance authority wallet or authority id',
    postgresql: {
      dataType: 'varchar',
      dataLength: 128,
    },
  })
  governanceAuthority: string;

  @property({
    type: 'string',
    required: true,
    description: 'Operations authority wallet or authority id',
    postgresql: {
      dataType: 'varchar',
      dataLength: 128,
    },
  })
  operationsAuthority: string;

  @property({
    type: 'string',
    required: true,
    description: 'Treasury authority wallet or authority id',
    postgresql: {
      dataType: 'varchar',
      dataLength: 128,
    },
  })
  treasuryAuthority: string;

  @property({
    type: 'string',
    required: true,
    description: 'Default token program',
    default: 'token-2022',
    postgresql: {
      dataType: 'varchar',
      dataLength: 32,
    },
  })
  defaultTokenProgram: string;

  @property({
    type: 'string',
    required: true,
    description: 'Default collateral mint',
    default: 'usdt',
    postgresql: {
      dataType: 'varchar',
      dataLength: 64,
    },
  })
  defaultCollateralMint: string;

  @property({
    type: 'number',
    required: true,
    description: 'Default soft cap in basis points',
    default: 8000,
    postgresql: {
      dataType: 'int',
    },
  })
  defaultSoftCapBps: number;

  @property({
    type: 'number',
    required: true,
    description: 'Default hard cap in basis points',
    default: 10000,
    postgresql: {
      dataType: 'int',
    },
  })
  defaultHardCapBps: number;

  @property({
    type: 'string',
    required: true,
    description: 'Default investment mode',
    default: 'public',
    jsonSchema: {
      enum: ['public', 'whitelist'],
    },
    postgresql: {
      dataType: 'varchar',
      dataLength: 32,
    },
  })
  defaultInvestmentMode: string;

  @property({
    type: 'string',
    required: true,
    description: 'Default fail policy key',
    default: 'refund',
    postgresql: {
      dataType: 'varchar',
      dataLength: 32,
    },
  })
  defaultFailPolicy: string;

  @property({
    type: 'string',
    required: true,
    description: 'Current platform state',
    default: 'active',
    jsonSchema: {
      enum: ['active', 'paused', 'maintenance'],
    },
    postgresql: {
      dataType: 'varchar',
      dataLength: 32,
    },
  })
  platformState: string;

  @property({
    type: 'number',
    required: true,
    description: 'Active policy version for new instances',
    default: 1,
    postgresql: {
      dataType: 'int',
    },
  })
  policyVersion: number;
}

export interface PlatformRegistryRelations {
  // describe navigational properties here
}

export type PlatformRegistryWithRelations = PlatformRegistry & PlatformRegistryRelations;
