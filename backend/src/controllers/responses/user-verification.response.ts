import {getModelSchemaRef, ResponsesObject} from '@loopback/rest';
import {User} from '../../models';
import {ajvValidtionErrorResponseExample, errorResponse, errorResponsesWithSameCode, forbiddenResponse, r422, unauthorizedResponse} from './response';

export const userVerificationRequestResponse: ResponsesObject = {
  ...unauthorizedResponse,
  '200': {
    description: 'User Verification Request saved',
    content: {
      'application/json': {
        schema: getModelSchemaRef(User)
      },
    }
  },
  '400': {
    description: 'Bad File request',
    content: errorResponse(400, 'Arhivos incorrectos', 'BadRequestError')
  },
  '404': {
    description: 'Country not found',
    content: errorResponse(404, 'Entity not found: Country with id: ')
  },
  '422': {
    description: 'Validation Error',
    content: {
      'application/json': {
        examples: {
          userDataValidationError: ajvValidtionErrorResponseExample,
          userFileUncomplete: {
            value: {
              "error": {
                "statusCode": 422,
                "name": "UnprocessableEntityError",
                "message": "Se requieren los tres archivos"
              }
            }
          },
          userDataNotFound: {
            value: {
              "error": {
                "statusCode": 422,
                "name": "UnprocessableEntityError",
                "message": "No se han enviado los datos de usuario"
              }
            }
          },
          countyNotFound: {
            value: {
              "error": {
                "statusCode": 422,
                "name": "UnprocessableEntityError",
                "message": "Id de país no encontrado"
              }
            }
          },
          regionNotFound: {
            value: {
              "error": {
                "statusCode": 422,
                "name": "UnprocessableEntityError",
                "message": "Región no válida para este país"
              }
            }
          }
        }
      },
    }
  }
}

export const userVerificationResponse: ResponsesObject = {
  ...unauthorizedResponse,
  ...forbiddenResponse,
  '204': {
    description: 'User Verification saved',
  },
  '400': {
    description: 'User or verification request not found',
    content: errorResponse(400, 'El id de usuario es inválido')
  },
  '404': {
    description: 'User or verification request not found',
    content: errorResponsesWithSameCode(
      404,
      ['Usuario no encontrado', 'El usuario no tiene solicitudes de verificación pendientes']
    )
  },
  '413': {
    description: 'Files too large',
    content: errorResponse(413, 'El archivo $nombre supera el límite de 50MB')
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


export const userUpdateRoleResponse: ResponsesObject = {
  ...unauthorizedResponse,
  ...forbiddenResponse,
  '204': {
    description: 'User Verification saved',
  },
  '400': {
    description: 'Invalid id formar',
    content: errorResponse(400, 'El id de usuario es inválido')
  },
  '404': {
    description: 'User  not found',
    content: errorResponse(404, 'Usuario no encontrado')
  },
}
