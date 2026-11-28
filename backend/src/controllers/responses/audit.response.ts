import {ResponsesObject} from '@loopback/rest';
import {errorResponse, forbiddenResponse, unauthorizedResponse} from './response';

export const deleteAuditResponse: ResponsesObject = {
  ...unauthorizedResponse,
  ...forbiddenResponse,
  '204': {
    description: 'Deleted successfully',
  },
  '400': {
    description: 'Invalid Milestone id',
    content: errorResponse(400, 'Id de audit inválido', 'BadRequestError')
  },
  '404': {
    description: 'Milestone not found or not owned by logged user',
    content: errorResponse(404, 'No se encuentra el audit')
  },
  '500': {
    description: 'File delete from cloud failed',
    content: errorResponse(500, 'No fue posible eliminar los archivos', 'InternalServerError')
  }
}
