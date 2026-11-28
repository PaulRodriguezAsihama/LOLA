import {belongsTo, model, property} from '@loopback/repository';
import {Project, ProjectWithRelations} from './project.model';
import {TimeStamp} from './time-stamp.model';

@model({
  description: 'Token model to save a project token basic data',
  settings: {
    forceId: false,
    foreignKeys: {
      project: {
        name: 'fk_token_project',
        foreignKey: 'projectid',
        entityKey: 'id',
        entity: 'Project',
      },
    }
  },
})
export class Token extends TimeStamp {
  @property({
    type: 'string',
    id: true,
    generated: true,
    useDefaultIdType: false,
    description: 'Token id',
    postgresql: {
      dataType: 'uuid',
    },
  })
  id: string;

  @property({
    type: 'string',
    description: 'The name of the token',
    postgresql: {
      dataType: 'varchar',
      dataLength: 64
    }
  })
  name?: string;

  @property({
    type: 'string',
    description: 'The abbreviated ticker of the token',
    postgresql: {
      dataType: 'varchar',
      dataLength: 64
    }
  })
  ticker?: string;

  @property({
    type: 'number',
    description: 'Token total amount supplied in a smart contract',
  })
  supply?: number;

  @property({
    type: 'number',
    postgresql: {
      dataType: 'real'
    },
    description: 'Token initial price',
  })
  price?: number;

  @property({
    type: 'number',
    default: 4,
    description: 'Token decimals amount',
  })
  decimalAmount?: number;

  @property({
    type: 'boolean',
    default: false,
    description: 'Token is burnable or not',
  })
  burnable?: boolean;

  @belongsTo(() => Project, {}, {postgresql: {dataType: 'uuid'}})
  projectId: string;

  constructor(data?: Partial<Token>) {
    super(data);
  }
}

export interface TokenRelations {
  project: ProjectWithRelations;
}

export type TokenWithRelations = Token & TokenRelations;
