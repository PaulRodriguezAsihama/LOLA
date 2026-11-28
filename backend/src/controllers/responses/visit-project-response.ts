import {ResponsesObject} from '@loopback/rest';
import {campaignInvestorSchema, campaignStatsSchema} from '../schemas/visit-project.schema';
import {errorResponse, forbiddenResponse, paginatedResponse, unauthorizedResponse} from './response';

const defaultVerificationResponses = {
  '400': {
    description: 'Invalid Project id',
    content: errorResponse(400, 'Id de proyecto inválido', 'BadRequestError')
  },
  '404': {
    description: 'Project not found or not owned by logged user',
    content: errorResponse(404, 'No se encuentra el proyecto')
  },
  '409': {
    description: 'Project already published',
    content: errorResponse(409, 'El proyecto aún no fué publicado', 'ConflictError')
  },
}

export const getCampaignStatsResponse: ResponsesObject = {
  ...unauthorizedResponse,
  ...forbiddenResponse,
  ...defaultVerificationResponses,
  '200': {
    description: 'Retrieved successfully',
    content: {
      'application/json': {
        schema: campaignStatsSchema
      }
    }
  },
}

export const getCampaignInvestorsResponse: ResponsesObject = {
  ...unauthorizedResponse,
  ...forbiddenResponse,
  ...defaultVerificationResponses,
  '200': {
    description: 'Retrieved successfully',
    content: {
      'application/json': {
        schema: paginatedResponse(campaignInvestorSchema)
      }
    }
  },
}
