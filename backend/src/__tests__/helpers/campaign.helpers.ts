import {CampaignState, PaymentPeriod} from '../../enums';

export const campaignId = 'f3081a06-5797-498b-b21b-6bccd804aab1';
export const relatedProjectId = 'afb5ec4a-644d-4825-bd3a-622f4f120eed';
export const notifyNewId = '6ba34274-e834-4ebe-8e44-dce12cd66c6e';

export const newMilestone = {
  targetDate: '2024-12-12',
  description: 'New milestone',
}

export const newPayment = {
  paymentDate: '2024-12-12',
  ratio: 50.5,
  profitability: 0.001,
}

export const newPeriodicPayment = {
  startPaymentDate: '2024-12-12',
  periodNum: 1,
  period: PaymentPeriod.MONTH,
  profitability: 70,
}

export const fakeCampaignData = {
  state: CampaignState.NOT_STARTED,
  startDate: new Date(),
  endDate: new Date(),
  minFundraisingGoal: '1000',
  fundraisingGoal: '4000',
  totalRaised: '10',
  tokenPrice: 10,
  warranty: '20',
  tokensSold: '0',
  incomes: '0',
  projectToken: '0x23423',
  usdtToken: '0x34534',
  isCollateralLocked: false,
}
