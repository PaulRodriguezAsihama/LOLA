import {getModelSchemaRef, ResponsesObject} from '@loopback/rest';
import {New} from '../../models';
import {ajvValidtionErrorResponseExample, errorResponse, errorResponsesWithSameCode, forbiddenResponse, paginatedResponse, r404, unauthorizedResponse} from './response';

const defaultVerificationResponses = {
  '400': {
    description: 'Invalid Project id',
    content: errorResponse(400, 'Id de proyecto inválido', 'BadRequestError')
  },
  '404': {
    description: 'Project not found or not owned by logged user',
    content: errorResponse(404, 'No se encuentra el proyecto de esta noticia')
  },
  '409': {
    description: 'Project not published yet',
    content: errorResponse(409, 'El proyecto no fué publicado, no se pueden publicar noticias aún', 'ConflictError')
  },
}

export const getNewsResponse: ResponsesObject = {
  '200': {
    description: 'Retrieve new list',
    content: {
      'application/json': {
        schema: paginatedResponse(getModelSchemaRef(New))
      },
    }
  },
  '404': {
    description: 'New with id not found',
    content: r404(),
  }
}

export const getNewTagsResponse: ResponsesObject = {
  '200': {
    description: 'Retrieve new tag list',
    content: {
      'application/json': {
        schema: {
          type: 'array',
          items: {
            type: 'string'
          }
        }
      },
    }
  }
}

export const getNewsByIdResponse: ResponsesObject = {
  '200': {
    description: 'Retrieve a new by id',
    content: {
      'application/json': {
        schema: getModelSchemaRef(New),
      },
    }
  },

}

export const draftNewResponse: ResponsesObject = {
  ...unauthorizedResponse,
  ...forbiddenResponse,
  ...defaultVerificationResponses,
  '200': {
    description: 'Created successfully',
    content: {
      'application/json': {
        schema: getModelSchemaRef(New)
      },
    }
  },
}

export const publishNewResponse: ResponsesObject = {
  ...unauthorizedResponse,
  ...forbiddenResponse,
  ...defaultVerificationResponses,
  '204': {
    description: 'Published successfully',
  },
  '409': {
    description: 'New already published',
    content: errorResponse(409, 'Esta noticia ya ha sido publicada', 'ConflictError')
  },
  '422': {
    description: 'Body Validation Failed',
    content: {
      'application/json': {
        examples: {
          userDataValidationError: ajvValidtionErrorResponseExample,
        }
      },
    }
  },
}

export const patchNewResponse: ResponsesObject = {
  ...unauthorizedResponse,
  ...forbiddenResponse,
  ...defaultVerificationResponses,
  '204': {
    description: 'Updated successfully'
  },
  '409': {
    description: 'New already published',
    content: errorResponse(409, 'No se puede editar una noticia publicada', 'ConflictError')
  },
  '422': {
    description: 'Body Validation Failed',
    content: {
      'application/json': {
        examples: {
          userDataValidationError: ajvValidtionErrorResponseExample,
          dataNotFound: {
            value: {
              "error": {
                "statusCode": 422,
                "name": "UnprocessableEntityError",
                "message": "No se han enviado los datos"
              }
            }
          },
        }
      },
    }
  },
  '413': {
    description: 'Files too large',
    content: errorResponse(413, 'El tamaño del archivo supera el límite de 5MB')
  },
  '500': {
    description: 'File upload to cloud failed',
    content: errorResponse(500, 'No fue posible guardar los archivos', 'InternalServerError')
  }
}

export const deleteNewResponse: ResponsesObject = {
  ...unauthorizedResponse,
  ...forbiddenResponse,
  ...defaultVerificationResponses,
  '204': {
    description: 'Delete successfully'
  },
  '404': {
    description: 'Project or new not found or not owned by logged user',
    content: errorResponsesWithSameCode(404, [
      'No se encuentra el proyecto de esta noticia',
      'No se encuentra la noticia'
    ])
  },
  '409': {
    description: 'New already posted',
    content: errorResponse(409, 'No se puede eliminar una noticia publicada', 'ConflictError')
  },
  '500': {
    description: 'File upload to cloud failed',
    content: errorResponse(500, 'No fue posible eliminar al noticia', 'InternalServerError')
  }
}
