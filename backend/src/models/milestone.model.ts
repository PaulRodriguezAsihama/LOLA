import {belongsTo, model, property} from '@loopback/repository';
import {Campaign, CampaignWithRelations} from './campaign.model';
import {TimeStamp} from './time-stamp.model';

@model({
  description: 'Milestone model to save the campaign readmap',
  settings: {
    forceId: false,
    foreignKeys: {
      campaign: {
        name: 'fk_milestone_campaign',
        foreignKey: 'campaignid',
        entityKey: 'id',
        entity: 'Campaign',
      },
    }
  },
})
export class Milestone extends TimeStamp {
  @property({
    type: 'string',
    id: true,
    generated: true,
    useDefaultIdType: false,
    description: 'Milestone id',
    postgresql: {
      dataType: 'uuid',
    },
  })
  id: string;

  @property({
    type: 'date',
    required: true,
    description: 'The target date of the milestone',
  })
  targetDate: Date;

  @property({
    type: 'string',
    required: true,
    description: 'Description of the milestone',
    postgresql: {
      dataType: 'varchar',
      dataLength: 64
    }
  })
  description: string;

  @belongsTo(() => Campaign, {}, {postgresql: {dataType: 'uuid'}})
  campaignId: string;

  constructor(data?: Partial<Milestone>) {
    super(data);
  }
}

export interface MilestoneRelations {
  campaign: CampaignWithRelations;
}

export type MilestoneWithRelations = Milestone & MilestoneRelations;
