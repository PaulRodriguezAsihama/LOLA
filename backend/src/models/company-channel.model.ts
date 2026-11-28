import {model, property} from '@loopback/repository';
import {TimeStamp} from './time-stamp.model';

@model({
  description: 'Company and Channel through model',
  settings: {
    forceId: false,
    foreignKeys: {
      company: {
        name: 'fk_companychannel_company',
        foreignKey: 'companyid',
        entityKey: 'id',
        entity: 'Company',
      },
      channel: {
        name: 'fk_companychannel_channel',
        foreignKey: 'channelid',
        entityKey: 'id',
        entity: 'Channel',
      },
    },
  },
})
export class CompanyChannel extends TimeStamp {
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
  channelId: string;

  constructor(data?: Partial<CompanyChannel>) {
    super(data);
  }
}

export interface CompanyChannelRelations {
  // describe navigational properties here
}

export type CompanyChannelWithRelations = CompanyChannel & CompanyChannelRelations;
