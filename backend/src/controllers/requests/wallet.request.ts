import {RequestBodyObject} from '@loopback/rest';

export const newWalletRequest: RequestBodyObject = {
  description: 'New wallet address',
  required: true,
  content: {
    'application/json': {
      schema: {
        type: 'object',
        additionalProperties: false,
        required: ['address'],
        properties: {
          address: {type: 'string', minLength: 1}
        }
      }
    }
  }
}
