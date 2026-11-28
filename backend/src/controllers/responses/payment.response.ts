import {ResponsesObject} from '@loopback/rest';
import {errorResponse, forbiddenResponse, unauthorizedResponse} from './response';

export const deletePaymentResponse: ResponsesObject = {
  ...unauthorizedResponse,
  ...forbiddenResponse,
  '204': {
    description: 'Deleted successfully',
  },
  '400': {
    description: 'Invalid Payment id',
    content: errorResponse(400, 'Id de pago inválido', 'BadRequestError')
  },
  '404': {
    description: 'Payment not found or not owned by logged user',
    content: errorResponse(404, 'No se encuentra el pago')
  },
  '409': {
    description: 'Project already published',
    content: errorResponse(409, 'El proyecto ya fué publicado, no se puede modificar ni eliminar', 'ConflictError')
  },
}
