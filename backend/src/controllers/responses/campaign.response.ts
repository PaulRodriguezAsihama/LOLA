import {getModelSchemaRef, ResponsesObject} from '@loopback/rest';
import _ from 'lodash';
import {Milestone, Payment} from '../../models';
import {errorResponse, errorResponsesWithSameCode, forbiddenResponse, r422, unauthorizedResponse} from './response';

const defaultVerificationResponses = {
  '400': {
    description: 'Invalid Campaign id',
    content: errorResponse(400, 'Id de campaña inválido', 'BadRequestError')
  },
  '404': {
    description: 'Company not found or not owned by logged user',
    content: errorResponse(404, 'No se encuentra la campaña')
  },
  '409': {
    description: 'Project already published or date validation failed',
    content: errorResponse(409, 'Error message', 'ConflictError')
  },
  '422': {
    description: 'Body Validation Failed',
    content: r422()
  },
}

export const updateCampaignResponse: ResponsesObject = {
  ...unauthorizedResponse,
  ...forbiddenResponse,
  ...defaultVerificationResponses,
  '204': {
    description: 'Updated successfully',
  },
  '404': {
    description: 'Company/new not found or not owned by logged user',
    content: errorResponsesWithSameCode(404, [
      'No se encuentra la campaña',
      'No se encuentra la noticia'
    ])
  },
  '409': {
    description: 'New id and end date required',
    content: errorResponsesWithSameCode(409, [
      'No se puede modificar las fechas de una campaña publicada sin una noticia',
      'En una campañá activa, la fecha de fin es obligatoria',
      'La campaña terminó, no se puede modificar'
    ], 'ConflictError')
  },
}

export const newCampaignMilestoneResponse: ResponsesObject = {
  ...unauthorizedResponse,
  ...forbiddenResponse,
  ...defaultVerificationResponses,
  '200': {
    description: 'Created successfully',
    content: {
      'application/json': {
        schema: getModelSchemaRef(Milestone)
      },
    }
  },
}

export const newCampaignPaymentResponse: ResponsesObject = {
  ...unauthorizedResponse,
  ...forbiddenResponse,
  ...defaultVerificationResponses,
  '200': {
    description: 'Created successfully',
    content: {
      'application/json': {
        schema: getModelSchemaRef(Payment)
      },
    }
  },
}

export const updateCampaignPeriodicPaymentResponse: ResponsesObject = {
  ...unauthorizedResponse,
  ...forbiddenResponse,
  ...defaultVerificationResponses,
  '204': {
    description: 'Updated successfully',
  },
}

export const cancelCampaignResponse: ResponsesObject = {
  ...unauthorizedResponse,
  ...forbiddenResponse,
  ...(_.omit(defaultVerificationResponses, '422')),
  '204': {
    description: 'Canceled successfully',
  },
  '404': {
    description: 'Company not found or not owned by logged user or new not found',
    content: errorResponsesWithSameCode(404, [
      'No se encuentra la campaña',
      'No se encuentra la noticia'
    ])
  },
  '409': {
    description: 'Campaign not published',
    content: errorResponse(409, 'La campaña aún no fué publicada, no se puede cancelar', 'ConflictError')
  },

}
