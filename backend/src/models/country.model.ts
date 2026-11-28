import {UserWithRelations} from '@loopback/authentication-jwt';
import {Entity, hasMany, model, property} from '@loopback/repository';
import {User} from './user.model';

@model({
  description: 'Country model with their regions',
  settings: {
    forceId: false,
    allowExtendedOperators: true,
  }
})
export class Country extends Entity {
  @property({
    type: 'string',
    id: true,
    generated: false,
    useDefaultIdType: false,
    description: 'Country id',
    postgresql: {
      dataType: 'uuid',
    },
  })
  id: string;

  @property({
    type: 'string',
    required: true,
    description: 'The name of the country',
    postgresql: {
      dataType: 'varchar',
    }
  })
  name: string;

  @property({
    type: 'string',
    required: true,
    description: 'The ISO code of the country',
    postgresql: {
      dataType: 'varchar',
    }
  })
  nameISO: string;

  @property({
    type: 'array',
    itemType: 'string',
    required: false,
    default: [],
    description: 'The regions of the country',
    postgresql: {
      dataType: 'varchar[]',
    }
  })
  regions: string[];

  @hasMany(() => User)
  users: User[];

  constructor(data?: Partial<Country>) {
    super(data);
  }
}

export interface CountryRelations {
  users: UserWithRelations[];
}

export type CountryWithRelations = Country & CountryRelations;
