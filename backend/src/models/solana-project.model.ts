import {model, property} from '@loopback/repository';
import {TimeStamp} from './time-stamp.model';

@model({
  description: 'Solana project with its mint for independent tokenization on Solana',
  settings: {
    forceId: false,
    allowExtendedOperators: true,
    indexes: {
      uniqueProjectId: {keys: {projectId: 1}, options: {unique: true}},
    },
  },
})
export class SolanaProject extends TimeStamp {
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
    description: 'Deterministic project identifier derived from SolanaPdaService',
  })
  projectId: string;

  @property({
    type: 'string',
    required: true,
    postgresql: {dataType: 'varchar', dataLength: 255},
    description: 'Project name',
  })
  name: string;

  @property({
    type: 'string',
    required: true,
    postgresql: {dataType: 'varchar', dataLength: 32},
    description: 'Project token symbol/ticker',
  })
  symbol: string;

  @property({
    type: 'number',
    required: true,
    postgresql: {dataType: 'bigint'},
    description: 'Total token supply for the project mint',
  })
  supply: number;

  @property({
    type: 'number',
    required: true,
    default: 9,
    postgresql: {dataType: 'int'},
    description: 'Number of decimals for the project mint',
  })
  decimals: number;

  @property({
    type: 'string',
    required: true,
    postgresql: {dataType: 'varchar', dataLength: 128},
    description: 'Solana PDA address of the project account',
  })
  projectPda: string;

  @property({
    type: 'string',
    required: true,
    postgresql: {dataType: 'varchar', dataLength: 128},
    description: 'Solana PDA address of the project mint',
  })
  mintPda: string;

  @property({
    type: 'string',
    postgresql: {dataType: 'varchar', dataLength: 128},
    description: 'Solana PDA address of the project metadata (optional)',
  })
  metadataPda?: string;

  @property({
    type: 'string',
    required: true,
    postgresql: {dataType: 'varchar', dataLength: 128},
    description: 'Authority wallet address that controls the project',
  })
  authority: string;

  @property({
    type: 'string',
    required: true,
    default: 'active',
    jsonSchema: {enum: ['active', 'paused', 'closed']},
    postgresql: {dataType: 'varchar', dataLength: 32},
    description: 'Current status of the Solana project',
  })
  status: string;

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
    description: 'Additional project metadata (image, description, attributes)',
  })
  metadata?: object;

  @property({
    type: 'boolean',
    postgresql: {dataType: 'boolean', columnName: 'istest'},
    description: 'Indicates if this is an E2E/test project (default: false)',
    default: false,
  })
  isTest: boolean;

  constructor(data?: Partial<SolanaProject>) {
    super(data);
  }
}

export interface SolanaProjectRelations {
  // No relations defined yet
}

export type SolanaProjectWithRelations = SolanaProject & SolanaProjectRelations;
