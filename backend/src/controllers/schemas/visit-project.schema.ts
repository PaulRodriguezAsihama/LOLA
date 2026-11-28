import {SchemaObject} from '@loopback/rest';

export interface VisitModel {
  timestamp: string;
  visits: number;
}

export interface CampaignStatsModel {
  totalVisits: number;
  visitsByDay: VisitModel[];
  minFundraisingGoal: string;
  fundraisingGoal: string;
  totalAmountRaised: string;
  targetRaised: number;
  investorsCount: number;
}

export const campaignStatsSchema: SchemaObject = {
  type: 'object',
  properties: {
    totalVisits: {type: 'number'},
    minFundraisingGoal: {type: 'number'},
    fundraisingGoal: {type: 'number'},
    totalAmountRaised: {type: 'number'},
    targetRaised: {type: 'number'},
    investorsCount: {type: 'number'},
    tokensSold: {type: 'number'},
    incomes: {type: 'number'},
    potosiBalance: {type: 'number'},
    visitsByDay: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          timestamp: {type: 'string', format: 'date'},
          visits: {type: 'number'}
        }
      }
    }
  },
}

export interface CampaignInvestorModel {
  name?: string;
  lastName?: string;
  email?: string;
  investDate: Date;
  investAmount: string;
}

export const campaignInvestorSchema: SchemaObject = {
  type: 'object',
  properties: {
    name: {type: 'string'},
    lastName: {type: 'string'},
    email: {type: 'string', format: 'email'},
    investDate: {type: 'string', format: 'date'},
    investAmount: {type: 'number'}
  },
}
