import {belongsTo, model, property} from '@loopback/repository';
import {PaymentPeriod} from '../enums';
import {Campaign, CampaignWithRelations} from './campaign.model';
import {TimeStamp} from './time-stamp.model';

@model({
  description: 'PeriodicPayment model to save the payments of a permanent project',
  settings: {
    forceId: false,
    foreignKeys: {
      campaign: {
        name: 'fk_periodicpayment_campaign',
        foreignKey: 'campaignid',
        entityKey: 'id',
        entity: 'Campaign',
      },
    }
  },
})
export class PeriodicPayment extends TimeStamp {
  @property({
    type: 'string',
    id: true,
    generated: true,
    useDefaultIdType: false,
    description: 'PeriodicPayment id',
    postgresql: {
      dataType: 'uuid',
    },
  })
  id: string;

  @property({
    type: 'date',
    description: 'The start date of the payments',
  })
  startPaymentDate?: Date;

  @property({
    type: 'number',
    description: 'Period number of payments',
  })
  periodNum?: number;

  @property({
    type: 'string',
    default: PaymentPeriod.MONTH,
    description: 'The period of the payment tha can be one of:' + Object.values(PaymentPeriod),
    postgresql: {
      dataType: 'varchar',
      dataLength: 16
    },
    jsonSchema: {
      enum: Object.values(PaymentPeriod)
    }
  })
  period: PaymentPeriod;

  @property({
    type: 'number',
    postgresql: {
      dataType: 'real'
    },
    description: 'Expected profit percentage of the investment by each payment',
  })
  profitability?: number;

  @belongsTo(() => Campaign, {}, {postgresql: {dataType: 'uuid'}})
  campaignId: string;

  constructor(data?: Partial<PeriodicPayment>) {
    super(data);
  }
}

export interface PeriodicPaymentRelations {
  campaign: CampaignWithRelations;
}

export type PeriodicPaymentWithRelations = PeriodicPayment & PeriodicPaymentRelations;
