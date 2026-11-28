import {ResponsesObject} from '@loopback/rest'
import {errorResponse, forbiddenResponse, r422, unauthorizedResponse} from './response'

const defaultVerificationResponses = {
  '400': {
    description: 'Invalid Token id',
    content: errorResponse(400, 'Id de token inválido', 'BadRequestError')
  },
  '404': {
    description: 'Token not found or not owned by logged user',
    content: errorResponse(404, 'Token no encontrado')
  }
}

export const patchTokenResponse: ResponsesObject = {
  ...unauthorizedResponse,
  ...forbiddenResponse,
  ...defaultVerificationResponses,
  '204': {
    description: 'Updated successfully',
  },
  '422': {
    description: 'Body Validation Failed',
    content: r422()
  },
}
