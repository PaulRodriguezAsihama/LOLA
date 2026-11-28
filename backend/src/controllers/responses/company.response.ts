import {getModelSchemaRef, ResponsesObject} from '@loopback/rest';
import _ from 'lodash';
import {TeamMember} from '../../models';
import {errorResponse, errorResponsesWithSameCode, forbiddenResponse, r422, unauthorizedResponse} from './response';

const defaultVerificationResponses = {
  '400': {
    description: 'Invalid Company id',
    content: errorResponse(400, 'Id de empresa inválido', 'BadRequestError')
  },
  '404': {
    description: 'Company not found or not owned by logged user',
    content: errorResponse(404, 'Empresa no encontrada')
  },
  '409': {
    description: 'Project already published',
    content: errorResponse(409, 'El proyecto ya fué publicado, no se puede modificar ni eliminar', 'ConflictError')
  },
}

export const patchCompanyResponse: ResponsesObject = {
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

export const newCompanyTeamMemberResponse: ResponsesObject = {
  ...unauthorizedResponse,
  ...forbiddenResponse,
  ...defaultVerificationResponses,
  '200': {
    description: 'Created successfully',
    content: {
      'application/json': {
        schema: getModelSchemaRef(TeamMember)
      },
    }
  },
  '400': {
    description: 'Invalid Company id or enough members registered',
    content: errorResponsesWithSameCode(400, [
      'Id de empresa inválido',
      'Solo se puede agregar un máximo de 3 miembros al equipo'
    ], 'BadRequestError')
  },
  '409': {
    description: 'Invalid Company id or enough members registered',
    content: errorResponse(409, 'Ya hay un usuario con el mismo correo', 'ConflictError')
  },
  '422': {
    description: 'Body Validation Failed',
    content: r422()
  },
  '500': {
    description: 'File upload to cloud failed',
    content: errorResponse(500, 'No fue posible guardar los archivos', 'InternalServerError')
  }
}


export const selectCompanyTeamMemberResponse: ResponsesObject = {
  ...unauthorizedResponse,
  ...forbiddenResponse,
  ...(_.omit(defaultVerificationResponses, '409')),
  '200': {
    description: 'Created successfully',
    content: {
      'application/json': {
        schema: getModelSchemaRef(TeamMember)
      },
    }
  },
  '400': {
    description: 'Invalid Company id or enough members registered',
    content: errorResponsesWithSameCode(400, [
      'Id de empresa inválido',
      'Solo se puede agregar un máximo de 3 miembros al equipo'
    ], 'BadRequestError')
  },
  '422': {
    description: 'Body Validation Failed',
    content: r422()
  },
  '500': {
    description: 'File upload to cloud failed',
    content: errorResponse(500, 'No fue posible guardar los archivos', 'InternalServerError')
  }
}

export const patchCompanyFileResponse: ResponsesObject = {
  ...unauthorizedResponse,
  ...forbiddenResponse,
  ...defaultVerificationResponses,
  '204': {
    description: 'Updated successfully',
  },
  '413': {
    description: 'Files too large',
    content: errorResponse(413, 'El tamaño del archivo supera el límite de 5MB', 'PayloadTooLargeError')
  },
  '422': {
    description: 'File validation required failed',
    content: errorResponse(413, 'El archivo es obligatorio', 'UnprocessableEntityError')
  },
  '500': {
    description: 'File upload to cloud failed',
    content: errorResponse(500, 'No fue posible guardar los archivos', 'InternalServerError')
  }
}

export const deleteCompanyFileResponse: ResponsesObject = {
  ...unauthorizedResponse,
  ...forbiddenResponse,
  ...defaultVerificationResponses,
  '204': {
    description: 'Deleted successfully',
  },
  '404': {
    description: 'Company not found or not owned by logged user or file not found',
    content: errorResponsesWithSameCode(404, [
      'Empresa no encontrada',
      'No se encontró el archivo'
    ])
  },
  '500': {
    description: 'File delete from cloud failed',
    content: errorResponse(500, 'No fue posible eliminar los archivos', 'InternalServerError')
  }
}
