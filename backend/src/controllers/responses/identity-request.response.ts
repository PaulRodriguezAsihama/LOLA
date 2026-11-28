import {ResponsesObject} from '@loopback/rest';
import {errorResponse, r404, r422} from './response';

export const patchIdentityRequestResponses: ResponsesObject = {
  '204': {
    description: 'Updated successfully',
  },
  '400': {
    description: 'Invalid Identity Request id',
    content: errorResponse(400, 'Invalid id', 'BadRequestError')
  },
  '422': {
    description: 'For an incorrect body',
    content: r422(),
  },
  '404': {
    description: 'IdentityRequest not found',
    content: r404(),
  },
}
