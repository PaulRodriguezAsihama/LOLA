import {getModelSchemaRef, ResponsesObject} from '@loopback/rest';
import {Project} from '../../models';
import {errorResponse, forbiddenResponse, unauthorizedResponse} from './response';

export const newTestProjectResponses: ResponsesObject = {
  ...unauthorizedResponse,
  ...forbiddenResponse,
  '200': {
    description: 'Created successfully',
    content: {
      'application/json': {
        schema: getModelSchemaRef(Project, {includeRelations: false})
      }
    }
  },
  '404': {
    description: 'User not found',
    content: errorResponse(404, 'User not found'),
  }
}
