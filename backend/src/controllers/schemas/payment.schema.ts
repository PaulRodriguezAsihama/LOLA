import {SchemaObject} from 'ajv';
import {PaymentPeriod} from '../../enums';

export interface PaymentModel {
  paymentDate: string;
  ratio: number;
  profitability: number;
}

export const paymentSchema: SchemaObject = {
  type: 'object',
  additionalProperties: false,
  required: ['paymentDate', 'ratio', 'profitability'],
  properties: {
    paymentDate: {
      type: 'string',
      format: 'date',
    },
    ratio: {
      type: 'number',
      minimum: 1,
      maximum: 100,
    },
    profitability: {
      type: 'number',
      minimum: 0.001,
      maximum: 100,
    },
  },
}

export interface PeriodicPaymentModel {
  startPaymentDate?: string;
  periodNum?: number;
  period?: PaymentPeriod;
  profitability?: number;
}

export const periodicPaymentSchema: SchemaObject = {
  type: 'object',
  additionalProperties: false,
  properties: {
    startPaymentDate: {
      type: 'string',
      format: 'date',
    },
    periodNum: {
      type: 'number',
      minimum: 1,
      maximum: 24
    },
    period: {
      type: 'string',
      enum: Object.values(PaymentPeriod),
    },
    profitability: {
      type: 'number',
      minimum: 0.001,
      maximum: 100,
    },
  },
}

export const fullPeriodicPaymentSchema: SchemaObject = {
  type: 'object',
  properties: {
    ...periodicPaymentSchema.properties,
    startPaymentDate: {
      type: 'object',
      errorMessage: 'La fecha de inicio de pago es obligatoria'
    },
    periodNum: {
      type: 'number',
      errorMessage: 'La magnitud de período es obligatorio',
    },
    period: {
      type: 'string',
      errorMessage: 'El período de pago es obligatorio',
    },
    profitability: {
      type: 'number',
      errorMessage: 'El % estimado de renta es obligatorio',
    },
  },
  required: ['startPaymentDate', 'periodNum', 'period', 'profitability'],
  errorMessage: {
    properties: {
      startPaymentDate: 'La fecha de inicio de pago es obligatoria',
      periodNum: 'La magnitud de período es obligatorio',
      period: 'El período de pago es obligatorio',
      profitability: 'El % estimado de renta es obligatorio',
    },
  }
}
