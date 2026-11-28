import {belongsTo, model, property} from '@loopback/repository';
import {Campaign, CampaignWithRelations} from './campaign.model';
import {FileStorage, FileStorageWithRelations} from './file-storage.model';
import {TimeStamp} from './time-stamp.model';

@model({
  description: 'Campaign and FileStorage through model',
  settings: {
    forceId: false,
    foreignKeys: {
      campaign: {
        name: 'fk_campaignfilestorage_campaign',
        foreignKey: 'campaignid',
        entityKey: 'id',
        entity: 'Campaign',
      },
      channel: {
        name: 'fk_campaignfilestorage_filestorage',
        foreignKey: 'filestorageid',
        entityKey: 'id',
        entity: 'FileStorage',
      },
    },
  },
})
export class CampaignFileStorage extends TimeStamp {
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
    description: 'An tag to identify the campaign file',
    postgresql: {
      dataType: 'varchar',
      dataLength: 16
    },
  })
  tag: string;

  @belongsTo(() => Campaign, {}, {postgresql: {dataType: 'uuid'}})
  campaignId: string;

  @belongsTo(() => FileStorage, {}, {postgresql: {dataType: 'uuid'}})
  fileStorageId: string;

  constructor(data?: Partial<CampaignFileStorage>) {
    super(data);
  }
}

export interface CampaignFileStorageRelations {
  campaign: CampaignWithRelations;
  fileStorage: FileStorageWithRelations;
}

export type CampaignFileStorageWithRelations = CampaignFileStorage & CampaignFileStorageRelations;
