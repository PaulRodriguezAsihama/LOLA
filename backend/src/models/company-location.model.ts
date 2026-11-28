import {model, property} from '@loopback/repository';
import {TimeStamp} from './time-stamp.model';

@model({
  description: 'Company and Location through model',
  settings: {
    forceId: false,
    foreignKeys: {
      company: {
        name: 'fk_companylocation_company',
        foreignKey: 'companyid',
        entityKey: 'id',
        entity: 'Company',
      },
      location: {
        name: 'fk_companylocation_location',
        foreignKey: 'locationid',
        entityKey: 'id',
        entity: 'Location',
      },
    },
  },
})
export class CompanyLocation extends TimeStamp {
  @property({
    type: 'string',
    id: true,
    generated: true,
    useDefaultIdType: false,
    description: 'CompanyLocation id',
    postgresql: {
      dataType: 'uuid',
    },
  })
  id: string;

  @property({
    type: 'string',
    required: true,
    postgresql: {
      dataType: 'uuid',
    },
  })
  companyId: string;

  @property({
    type: 'string',
    required: true,
    postgresql: {
      dataType: 'uuid',
    },
  })
  locationId: string;

  constructor(data?: Partial<CompanyLocation>) {
    super(data);
  }
}

export interface CompanyLocationRelations {
  // describe navigational properties here
}

export type CompanyLocationWithRelations = CompanyLocation & CompanyLocationRelations;
