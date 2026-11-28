import {belongsTo, model, property} from '@loopback/repository';
import {Campaign, CampaignWithRelations} from './campaign.model';
import {TimeStamp} from './time-stamp.model';

@model({
  description: 'Payment model to save the payments of a temporal project',
  settings: {
    forceId: false,
    foreignKeys: {
      campaign: {
        name: 'fk_payment_campaign',
        foreignKey: 'campaignid',
        entityKey: 'id',
        entity: 'Campaign',
      },
    }
  },
})
export class Payment extends TimeStamp {
  @property({
    type: 'string',
    id: true,
    generated: true,
    useDefaultIdType: false,
    description: 'Payment id',
    postgresql: {
      dataType: 'uuid',
    },
  })
  id: string;

  @property({
    type: 'date',
    required: true,
    description: 'The payment target date',
  })
  paymentDate: Date;

  @property({
    type: 'number',
    postgresql: {
      dataType: 'real'
    },
    required: true,
    description: 'Ratio of the investment plus the interest to pay',
  })
  ratio: number;

  @property({
    type: 'number',
    postgresql: {
      dataType: 'real'
    },
    required: true,
    description: 'Expected profit percentage of the investment by the payment date',
  })
  profitability: number;

  @belongsTo(() => Campaign, {}, {postgresql: {dataType: 'uuid'}})
  campaignId: string;

  constructor(data?: Partial<Payment>) {
    super(data);
  }
}

export interface PaymentRelations {
  campaign: CampaignWithRelations;
}

export type PaymentWithRelations = Payment & PaymentRelations;
