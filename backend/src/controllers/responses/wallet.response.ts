import {getModelSchemaRef, ResponsesObject} from '@loopback/rest';
import {Wallet} from '../../models';
import {errorResponse, r422, unauthorizedResponse} from './response';

export const postWalletResponses: ResponsesObject = {
  ...unauthorizedResponse,
  '200': {
    description: 'Wallet created successfully',
    content: {
      'application/json': {
        schema: getModelSchemaRef(Wallet),
      }
    }
  },
  '400': {
    description: 'Wallet already exists',
    content: errorResponse(400, 'Esta billetera ya existe', 'BadRequestError')
  },
  '422': {
    desctiption: 'Body validation failed',
    content: r422()
  }
}

export const getUserWalletResponses: ResponsesObject = {
  ...unauthorizedResponse,
  '200': {
    description: 'Wallet list returned successfully',
    content: {
      'application/json': {
        schema: {
          type: 'array',
          items: getModelSchemaRef(Wallet),
        },
      }
    }
  }
}
