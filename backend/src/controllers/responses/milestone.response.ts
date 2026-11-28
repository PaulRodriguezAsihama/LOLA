import {ResponsesObject} from '@loopback/rest';
import {errorResponse, forbiddenResponse, r422, unauthorizedResponse} from './response';

export const updateMilestoneResponse: ResponsesObject = {
  ...unauthorizedResponse,
  ...forbiddenResponse,
  '204': {
    description: 'Updated successfully',
  },
  '400': {
    description: 'Invalid Milestone id',
    content: errorResponse(400, 'Id de meta inválido', 'BadRequestError')
  },
  '404': {
    description: 'Milestone not found or not owned by logged user',
    content: errorResponse(404, 'No se encuentra la metal')
  },
  '422': {
    description: 'Body Validation Failed',
    content: r422()
  },
}

export const deleteMilestoneResponse: ResponsesObject = {
  ...unauthorizedResponse,
  ...forbiddenResponse,
  '204': {
    description: 'Deleted successfully',
  },
  '400': {
    description: 'Invalid Milestone id',
    content: errorResponse(400, 'Id de meta inválido', 'BadRequestError')
  },
  '404': {
    description: 'Milestone not found or not owned by logged user',
    content: errorResponse(404, 'No se encuentra la meta')
  },
}
