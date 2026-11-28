import {SchemaObject} from 'ajv';
import {fullPeriodicPaymentSchema} from './payment.schema';

export interface CampaignModel {
  name?: string;
  description?: string;
  tokenSupply?: number;
  tokenUnexpectedVariation?: number;
  paymentDateRange?: number;
  delayMaxTimes?: number;
  fundraisingGoal?: number;
  minFundraisingGoal?: number;
  warranty?: number;
  startDate?: string;
  endDate?: string;
  notifyNewId?: string;
}

export const campaignSchema: SchemaObject = {
  type: 'object',
  additionalProperties: false,
  properties: {
    name: {type: 'string', maxLength: 64},
    description: {type: 'string', maxLength: 255},
    tokenSupply: {type: 'number', minimum: 0},
    tokenUnexpectedVariation: {type: 'number'},
    paymentDateRange: {type: 'number', minimum: 0, maximum: 100},
    delayMaxTimes: {type: 'number', minimum: 0, maximum: 5},
    fundraisingGoal: {type: 'number', minimum: 1000, maximum: 100000000, multipleOf: 0.01},
    minFundraisingGoal: {type: 'number', minimum: 0.01, maximum: 100000000, multipleOf: 0.01},
    warranty: {type: 'number', minimum: 0.001, maximum: 100, multipleOf: 0.001},
    startDate: {type: 'string', format: 'date', beforeDate: {time: 2, period: 'years'}},
    endDate: {type: 'string', format: 'date'},
    notifyNewId: {type: 'string', format: 'uuid'},
  },
}


export const fullCampaignSchema = (permanent: boolean): SchemaObject => ({
  type: 'object',
  properties: {
    paymentDateRange: {type: 'number', minimum: 0, errorMessage: 'Los días máximos de retraso son obligatorios'},
    //delayMaxTimes: {type: 'number', minimum: 0, maximum: 5, errorMessage: 'La cantidad máxima de retrasos es obligatoria'},
    fundraisingGoal: {type: 'number', minimum: 0, errorMessage: 'La meta de recaudación es obligatoria', },
    minFundraisingGoal: {type: 'number', minimum: 0, errorMessage: 'La meta mínima de recaudación es obligatoria', },
    warranty: {type: 'number', minimum: 0, errorMessage: 'La garantía es obligatoria', },
    startDate: {type: 'object', errorMessage: 'La fecha de inicio de ICO es obligatoria', },
    endDate: {type: 'object', errorMessage: 'La fecha de fin de ICO es obligatoria', },
    milestones: {
      type: 'array',
      minItems: 2,
      errorMessage: 'Debe agregar al menos dos objetivos para el roadmap',
    },
    ...(permanent
      ? {
        periodicPayments: {
          type: 'array',
          minItems: 1,
          items: fullPeriodicPaymentSchema
        }
      }
      : {
        payments: {
          type: 'array',
          minItems: 1,
        }
      }
    )
  },
  required: ['fundraisingGoal', 'warranty', 'startDate', 'endDate', 'milestones', permanent ? 'periodicPayments' : 'payments'],
  errorMessage: {
    properties: {
      paymentDateRange: 'Los días máximos de retraso son obligatorios',
      //delayMaxTimes: 'La cantidad máxima de retrasos es obligatoria',
      minFundraisingGoal: 'La meta mínima de recaudación es obligatoria',
      fundraisingGoal: 'La meta de recaudación es obligatoria',
      warranty: 'La garantía es obligatoria',
      startDate: 'La fecha de inicio de ICO es obligatoria',
      endDate: 'La fecha de fin de ICO es obligatoria',
      milestones: 'Debe agregar al menos dos objetivos para el roadmap',
      payments: 'Un proyecto temporal debe tener al menos un pago registrado',
      periodicPayments: 'Un proyecto perpetuo debe tener el pago periódico registrado'
    },
    required: {
      milestones: 'Debe agregar al menos dos objetivos para el roadmap',
      payments: 'Un proyecto temporal debe tener al menos un pago registrado',
      periodicPayments: 'Un proyecto perpetuo debe tener el pago periódico registrado'
    }
  }
})
