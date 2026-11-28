import {getModelSchemaRef, ResponsesObject} from '@loopback/rest';
import {Audit, Project, ProjectFileStorage} from '../../models';
import {ajvValidtionErrorResponseExample, errorResponse, errorResponsesWithSameCode, forbiddenResponse, paginatedResponse, r404, r422, unauthorizedResponse} from './response';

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
    content: errorResponse(409, 'El proyecto ya fué publicado, no se puede modificar ni eliminar', 'ConflictError')
  },
}

export const getProjectResponse: ResponsesObject = {
  ...unauthorizedResponse,
  ...forbiddenResponse,
  ...defaultVerificationResponses,
  '200': {
    description: 'Retrieved successfully',
    content: {
      'application/json': {
        schema: paginatedResponse(getModelSchemaRef(Project, {includeRelations: true}))
      }
    }
  },
}

export const getActiveProjectsResponse: ResponsesObject = {
  ...defaultVerificationResponses,
  '200': {
    description: 'Retrieved successfully',
    content: {
      'application/json': {
        schema: paginatedResponse(getModelSchemaRef(Project, {includeRelations: true}))
      }
    }
  },
}

export const getProjectByIdResponse: ResponsesObject = {
  '200': {
    description: 'Retrieved successfully',
    content: {
      'application/json': {
        schema: getModelSchemaRef(Project, {includeRelations: true})
      }
    }
  },
  '400': {
    description: 'Invalid Project id',
    content: errorResponse(400, 'Id de proyecto inválido', 'BadRequestError')
  }
}

export const patchProjectVisitResponse: ResponsesObject = {
  '204': {
    description: 'Visit registered successfully',
  },
  '400': {
    description: 'Invalid Project id',
    content: errorResponse(400, 'Id de proyecto inválido', 'BadRequestError')
  },
  '404': {
    description: 'Project not found',
    constent: r404()
  }
}

export const newProjectResponse: ResponsesObject = {
  ...unauthorizedResponse,
  ...forbiddenResponse,
  '200': {
    description: 'Created successfully',
    content: {
      'application/json': {
        schema: getModelSchemaRef(Project, {includeRelations: true})
      }
    }
  },
}

export const patchProjectResponse: ResponsesObject = {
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

export const patchProjectImageResponse: ResponsesObject = {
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

export const deleteProjectImageResponse: ResponsesObject = {
  ...unauthorizedResponse,
  ...forbiddenResponse,
  ...defaultVerificationResponses,
  '204': {
    description: 'Deleted successfully',
  },
  '404': {
    description: 'Project not found or not owned by logged user or file not found',
    content: errorResponsesWithSameCode(404, [
      'No se encuentra el proyecto',
      'No se encontró el archivo'
    ])
  },
  '500': {
    description: 'File delete from cloud failed',
    content: errorResponse(500, 'No fue posible elimiar los archivos', 'InternalServerError')
  }
}

export const postProjectAddDocumentResponse: ResponsesObject = {
  ...unauthorizedResponse,
  ...forbiddenResponse,
  ...defaultVerificationResponses,
  '200': {
    description: 'Saved successfully',
    content: {
      'application/json': {
        schema: getModelSchemaRef(ProjectFileStorage)
      },
    }
  },
  '400': {
    description: 'Invalid query parameters or limit of 10 files reached',
    content: errorResponsesWithSameCode(400, [
      'Id de proyecto inválido',
      'Solo se pueden subir 10 archivos adicionales al proyecto'
    ], 'BadRequestError')
  },
  '422': {
    description: 'Request body validation failed',
    content: errorResponsesWithSameCode(422, [
      'La descripción es obligatoria y debe tener un máximo de 64 caracteres',
      'El archivo es obligatorio'
    ], 'UnprocessableEntityError')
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

export const newProjectAuditResponse: ResponsesObject = {
  ...unauthorizedResponse,
  ...forbiddenResponse,
  ...defaultVerificationResponses,
  '200': {
    description: 'Created successfully',
    content: {
      'application/json': {
        schema: getModelSchemaRef(Audit)
      },
    }
  },
  '422': {
    description: 'Body Validation Failed',
    content: {
      'application/json': {
        examples: {
          userDataValidationError: ajvValidtionErrorResponseExample,
          userFileUncomplete: {
            value: {
              "error": {
                "statusCode": 422,
                "name": "UnprocessableEntityError",
                "message": "Se requiere la imagen"
              }
            }
          },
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

export const patchProjectPublishResponse: ResponsesObject = {
  ...unauthorizedResponse,
  ...forbiddenResponse,
  ...defaultVerificationResponses,
  '204': {
    description: 'Publish successful',
  },
  '422': {
    description: 'Validation failed',
    content: errorResponse(422, 'Mensaje de error', 'UnprocessableEntityError')
  },
  '500': {
    description: 'Contract interactions failed',
    content: errorResponse(500, 'No fue posible publicar el proyecto', 'InternalServerError')
  }
}

export const deleteProjectResponse: ResponsesObject = {
  ...unauthorizedResponse,
  ...forbiddenResponse,
  ...defaultVerificationResponses,
  '204': {
    description: 'Delete successful',
  },
  '500': {
    description: 'Project files deletion failed',
    content: errorResponse(500, 'No fue posible eliminar el proyecto', 'InternalServerError')
  }
}

export const softDeleteProjectResponse: ResponsesObject = {
  ...unauthorizedResponse,
  ...forbiddenResponse,
  '200': {
    description: 'Project marked for deletion',
    content: {
      'application/json': {
        schema: {
          type: 'object',
          properties: {
            message: {type: 'string'}
          }
        }
      }
    }
  },
  '400': {
    description: 'Invalid Project id',
    content: errorResponse(400, 'Id de proyecto inválido', 'BadRequestError')
  },
  '404': {
    description: 'Project not found',
    content: errorResponse(404, 'No se encuentra el proyecto')
  },
  '409': {
    description: 'Project already soft-deleted or in draft state',
    content: errorResponse(409, 'El proyecto ya fue marcado para eliminación', 'ConflictError')
  },
  '500': {
    description: 'On-chain close or file cleanup failed',
    content: errorResponse(500, 'No fue posible marcar el proyecto para eliminación', 'InternalServerError')
  }
}

export const restoreProjectResponse: ResponsesObject = {
  ...unauthorizedResponse,
  ...forbiddenResponse,
  '200': {
    description: 'Project restored',
    content: {
      'application/json': {
        schema: {
          type: 'object',
          properties: {
            message: {type: 'string'}
          }
        }
      }
    }
  },
  '400': {
    description: 'Invalid Project id',
    content: errorResponse(400, 'Id de proyecto inválido', 'BadRequestError')
  },
  '404': {
    description: 'No soft-deleted project found',
    content: errorResponse(404, 'No se encuentra un proyecto eliminado con ese id')
  },
  '500': {
    description: 'Restore failed',
    content: errorResponse(500, 'No fue posible restaurar el proyecto', 'InternalServerError')
  }
}

export const permanentDeleteProjectResponse: ResponsesObject = {
  ...unauthorizedResponse,
  ...forbiddenResponse,
  '204': {
    description: 'Permanent delete successful',
  },
  '400': {
    description: 'Invalid Project id',
    content: errorResponse(400, 'Id de proyecto inválido', 'BadRequestError')
  },
  '404': {
    description: 'No soft-deleted project found',
    content: errorResponse(404, 'No se encuentra un proyecto eliminado para borrado permanente')
  },
  '409': {
    description: 'Retention period not met',
    content: errorResponse(409, 'El proyecto debe estar en soft-delete por al menos 90 días', 'ConflictError')
  },
  '500': {
    description: 'Permanent delete failed',
    content: errorResponse(500, 'No fue posible eliminar el proyecto permanentemente', 'InternalServerError')
  }
}

export const getArchivedProjectsResponse: ResponsesObject = {
  ...unauthorizedResponse,
  ...forbiddenResponse,
  '200': {
    description: 'Retrieved successfully',
    content: {
      'application/json': {
        schema: paginatedResponse(getModelSchemaRef(Project, {includeRelations: true}))
      }
    }
  }
}
