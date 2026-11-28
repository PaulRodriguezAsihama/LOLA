import {RequestBodyObject} from '@loopback/rest';
import {paymentSchema, periodicPaymentSchema} from '../schemas/payment.schema';

export const PaymentRequest: RequestBodyObject = {
  description: 'Data to create',
  required: true,
  content: {
    'application/json': {
      schema: paymentSchema
    }
  }
}

export const PeriodicPaymentRequest: RequestBodyObject = {
  description: 'Data to update',
  required: true,
  content: {
    'application/json': {
      schema: periodicPaymentSchema
    }
  }
}
