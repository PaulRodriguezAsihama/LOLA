import {belongsTo, hasMany, model, property} from '@loopback/repository';
import {CampaignState} from '../enums';
import {CampaignFileStorage, CampaignFileStorageWithRelations} from './campaign-file-storage.model';
import {Milestone, MilestoneWithRelations} from './milestone.model';
import {Payment, PaymentWithRelations} from './payment.model';
import {PeriodicPayment, PeriodicPaymentWithRelations} from './periodic-payment.model';
import {Project, ProjectWithRelations} from './project.model';
import {TimeStamp} from './time-stamp.model';

@model({
  description: 'Campaign model to save a project campaign',
  settings: {
    forceId: false,
    foreignKeys: {
      project: {
        name: 'fk_campaign_project',
        foreignKey: 'projectid',
        entityKey: 'id',
        entity: 'Project',
      },
    }
  },
})
export class Campaign extends TimeStamp {
  @property({
    type: 'string',
    id: true,
    generated: true,
    useDefaultIdType: false,
    description: 'Campaign id',
    postgresql: {
      dataType: 'uuid',
    },
  })
  id: string;

  @property({
    type: 'string',
    description: 'The name of the campaign',
    postgresql: {
      dataType: 'varchar',
      dataLength: 64
    }
  })
  name?: string;

  @property({
    type: 'string',
    description: 'Description of the campaign',
    postgresql: {
      dataType: 'varchar',
      dataLength: 255
    }
  })
  description?: string;

  @property({
    type: 'number',
    postgresql: {
      dataType: 'real'
    },
    description: 'Token amount supplied to the campaign',
  })
  tokenSupply?: number;

  @property({
    type: 'number',
    postgresql: {
      dataType: 'real'
    },
    description: 'Token amount supply unexpected change, to add or remove tokens to the campaign',
  })
  tokenUnexpectedVariation?: number;

  @property({
    type: 'number',
    description: 'Campaign max days after the target date to make a payment',
  })
  paymentDateRange?: number;

  @property({
    type: 'number',
    default: 3,
    description: 'Campaign max times let to delay a payment',
  })
  delayMaxTimes?: number;

  @property({
    type: 'number',
    postgresql: {
      dataType: 'real'
    },
    description: 'ICO fundraising goal',
  })
  fundraisingGoal?: number;

  @property({
    type: 'number',
    postgresql: {
      dataType: 'real'
    },
    description: 'ICO minimun fundraising goal to exeute project',
  })
  minFundraisingGoal?: number;

  @property({
    type: 'number',
    postgresql: {
      dataType: 'real'
    },
    description: 'Campaign warranty in case of aborted project',
  })
  warranty?: number;

  @property({
    type: 'date',
    description: 'The date when the campaign starts',
  })
  startDate?: Date;

  @property({
    type: 'date',
    description: 'The date when the campaign ends',
  })
  endDate?: Date;

  @property({
    type: 'string',
    default: CampaignState.NOT_STARTED,
    description: 'The state of the campaigb that can be one of:' + Object.values(CampaignState),
    postgresql: {
      dataType: 'varchar',
      dataLength: 16
    },
    jsonSchema: {
      enum: Object.values(CampaignState)
    }
  })
  state: CampaignState;

  @property({
    type: 'string',
    description: 'Solana campaign account address (PDA)',
    postgresql: {
      dataType: 'varchar',
    }
  })
  contractAddress?: string;

  @property({
    type: 'date',
    description: 'The date when the token lock ends (for long-term projects)',
  })
  lockEndDate?: Date;

  @belongsTo(() => Project, {}, {postgresql: {dataType: 'uuid'}})
  projectId: string;

  @hasMany(() => Milestone)
  milestones?: Milestone[];

  @hasMany(() => Payment)
  payments?: Payment[];

  @hasMany(() => PeriodicPayment)
  periodicPayments?: PeriodicPayment[];

  @hasMany(() => CampaignFileStorage)
  campaignFileStorages?: CampaignFileStorage[];

  constructor(data?: Partial<Campaign>) {
    super(data);
  }
}

export interface CampaignRelations {
  project: ProjectWithRelations;
  milestones?: MilestoneWithRelations[];
  payments?: PaymentWithRelations[];
  periodicPayments?: PeriodicPaymentWithRelations[];
  campaignFileStorages?: CampaignFileStorageWithRelations[];
}

export type CampaignWithRelations = Campaign & CampaignRelations;
