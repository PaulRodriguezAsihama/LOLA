import {SchemaObject} from 'ajv';

export const errorResponse = (statusCode: number, message: string, name = 'NotFoundError') => ({
  'application/json': {
    example: {
      error: {
        statusCode,
        name,
        message,
      },
    },
  },
});

export const errorResponsesWithSameCode = (statusCode: number, messages: string[], name = 'NotFoundError') => {
  type Examples = {
    [name: string]: {
      value: {
        error: {
          statusCode: number,
          name: string,
          message: string,
        }
      }
    }
  }

  const responses: {
    [type: string]: {
      examples: Examples
    },
  } = {
    'application/json': {
      examples: {}
    },
  }

  for (const message of messages) {
    responses['application/json'].examples[message] = {
      value: {
        error: {
          statusCode,
          name,
          message,
        },
      }
    }
  }

  return responses;
}

export const r200 = (example: Object) => ({
  'application/json': {example},
});

export const r400 = () => ({
  'application/json': {
    example: {
      type: Object,
      properties: {
        code: {type: 'string'},
        message: {type: 'string'},
        name: {type: 'string'},
        statusCode: {type: 'number'},
      },
    },
  },
});
export const r401 = (message: string) => ({
  'application/json': {example: {statusCode: 401, name: 'UnauthorizedError', message}},
});
export const r403 = (message: string) => ({
  'application/json': {
    example: {
      statusCode: 403,
      name: 'ForbiddenError',
      message,
    },
  },
});
export const r404 = () => ({
  'application/json': {
    example: {
      type: Object,
      properties: {
        code: {type: 'string'},
        message: {type: 'string'},
        name: {type: 'string'},
        statusCode: {type: 'number'},
      },
    },
  },
});

export const r409 = (message: string) => ({
  'application/json': {example: {statusCode: 409, name: 'ConflictError', message}},
});

export const r422 = () => ({
  'application/json': {
    example: {
      statusCode: 422,
      name: 'UnprocessableEntityError',
      message: 'The request body is invalid. See error object `details` property for more info.',
      code: 'VALIDATION_FAILED',
      details: []
    },
  },
});
export const r423 = (message: string) => ({
  'application/json': {
    example: {
      statusCode: 423,
      name: 'LockedError',
      message,
    },
  },
});

export const r500 = (message: string = "Internal Server Error") => ({
  'application/json': {
    example: {
      statusCode: 500,
      message
    },
  },
});

export const paginatedResponse = (item: SchemaObject): SchemaObject => ({
  type: 'object',
  properties: {
    data: {
      type: 'array',
      items: item
    },
    count: {type: 'number'},
    pageSize: {type: 'number'},
  }
});

export const unauthorizedResponse = {
  '401': {
    description: 'Unauthorized',
    content: r401('Authorization header not found.'),
  }
}

export const forbiddenResponse = {
  '403': {
    description: 'Forbidden',
    content: r403('Access denied')
  }
}

export const ajvValidtionErrorResponseExample = {
  value: [{
    "instancePath": "/instance",
    "schemaPath": "#/properties/property",
    "keyword": "string",
    "params": {},
    "message": "error validation message"
  }]
}
