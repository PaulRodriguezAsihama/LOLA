import {ResponsesObject} from '@loopback/rest';
import {errorResponse, errorResponsesWithSameCode, forbiddenResponse, r422, unauthorizedResponse} from './response';

export const deleteTeamMemberResponse: ResponsesObject = {
  ...unauthorizedResponse,
  ...forbiddenResponse,
  '204': {
    description: 'Deleted successfully',
  },
  '400': {
    description: 'Invalid TeamMember id',
    content: errorResponse(400, 'Id de team-member inválido', 'BadRequestError')
  },
  '404': {
    description: 'TeamMember not found or not owned by logged user',
    content: errorResponse(404, 'No se encuentra el team-member')
  },
  '500': {
    description: 'File delete from cloud failed',
    content: errorResponse(500, 'No fue posible eliminar los archivos', 'InternalServerError')
  }
}

export const updateTeamMemberResponse: ResponsesObject = {
  ...unauthorizedResponse,
  ...forbiddenResponse,
  '204': {
    description: 'Updated successfully',
  },
  '400': {
    description: 'Invalid TeamMember id',
    content: errorResponsesWithSameCode(400, [
      'Id de team-member inválido',
      'Este miembro fué elegido, no se puede modificar'
    ], 'BadRequestError')
  },
  '404': {
    description: 'TeamMember not found or not owned by logged user',
    content: errorResponse(404, 'No se encuentra el team-member')
  },
  '422': {
    description: 'Body Validation Failed',
    content: r422()
  },
}

export const updateSelectedTeamMemberResponse: ResponsesObject = {
  ...unauthorizedResponse,
  ...forbiddenResponse,
  '204': {
    description: 'Updated successfully',
  },
  '400': {
    description: 'Invalid TeamMember id',
    content: errorResponsesWithSameCode(400, [
      'Id de team-member inválido',
      'Este miembro fué creado, no se puede modificar desde aquí'
    ], 'BadRequestError')
  },
  '404': {
    description: 'TeamMember not found or not owned by logged user',
    content: errorResponse(404, 'No se encuentra el team-member')
  },
  '422': {
    description: 'Body Validation Failed',
    content: r422()
  },
}

export const updateTeamMemberProfileResponse: ResponsesObject = {
  ...unauthorizedResponse,
  ...forbiddenResponse,
  '204': {
    description: 'Updated successfully',
  },
  '400': {
    description: 'Invalid TeamMember id',
    content: errorResponse(400, 'Id de team-member inválido', 'BadRequestError')
  },
  '404': {
    description: 'TeamMember not found or not owned by logged user',
    content: errorResponse(404, 'No se encuentra el team-member')
  },
  '500': {
    description: 'File upload to cloud failed',
    content: errorResponse(500, 'No fue posible guardar los archivos', 'InternalServerError')
  }
}
