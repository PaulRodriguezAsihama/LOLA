import {CountSchema} from '@loopback/repository';
import {ResponsesObject, getJsonSchema, getModelSchemaRef} from '@loopback/rest';
import {User} from '../../models';
import {errorResponse, paginatedResponse, r200, r400, r401, r403, r404, r409, r422, r423} from './response';

/**
 * CREATING
 * 1. Create response object
 * 2. Replace in endpoint
 * 3. Put in testing
 *
 * FIXING
 * 1. SELECT TITLE
 * 2. Select function
 */
//========================= RESPONSES  ================================
export const signUpResponse: ResponsesObject = {
  '200': {
    description: 'New user successfully registered',
    content: {
      'application/json': {
        schema: {
          id: {type: 'string'},
          email: {type: 'string'},
        }
      },
    },
  },
  '400': {
    description: 'When email already registered',
    content: r400(),
  },
  '422': {
    description: 'For an incorrect body',
    content: r422(),
  },
  '423': {
    description: 'When user is not verified yet',
    content: r423('Cuenta no verificada'),
  },
};

export const loginResponse: ResponsesObject = {
  '200': {
    description: 'When login got success',
    content: {
      'application/json': {
        schema: {
          type: 'object',
          properties: {
            token: {
              type: 'string'
            }
          },
        },
      }
    },
  },
  '401': {
    description: 'When email or password wrong',
    content: r401('Invalid email or password.'),
  },
  '403': {
    description: 'When old password',
    content: r403('Obsolete password'),
  },
  '423': {
    description: 'When user is not verified yet',
    content: r423('Account not verified'),
  },
  '422': {
    description: 'For an incorrect body',
    content: r422(),
  }
}

export const reSendResponse: ResponsesObject = {
  '200': {
    description: 'Email successfully re sent',
    content: r200({}),
  },
  '403': {
    description: 'Email or password wrong',
    content: r403('Obsolete password'),
  },
  '404': {
    description: "User's email doesn't exist",
    content: r404(),
  },
  '423': {
    description: 'User already verified',
    content: r423('User already verified'),
  },
};

export const preResetResponse: ResponsesObject = {
  '200': {
    description: 'Password successfully updated',
    content: r200({}),
  },
  '400': {
    description: 'Without body',
    content: r400(),
  },
  '404': {
    description: 'User not found',
    content: r404(),
  },
};

export const redirectToAppResponse: ResponsesObject = {
  '302': {
    description: 'Sucess redirect to app URL with token'
  }
}

export const resetPasswordResponse: ResponsesObject = {
  '200': {
    description: 'Contraseña actualizada exitosamente',
    content: r200({}),
  },
  '400': {
    description: 'Password alread userd',
    content: errorResponse(400, 'Password has already been used', 'BadRequestError')
  },
  '422': {
    description: 'For an incorrect body',
    content: r422(),
  },
  '404': {
    description: 'User not found',
    content: r404(),
  },
  '423': {
    description: 'User not verified',
    content: r423('User not verified'),
  },
};

export const validateEmailResponse: ResponsesObject = {
  '200': {
    description: 'Email successfully verified',
    content: r200({
      message: 'Email confirmado'
    }),
  },
  '404': {
    description: 'User not found',
    content: r404(),
  },
  '422': {
    description: 'For an incorrect body',
    content: r422(),
  },
  '409': {
    description: 'Email already in use',
    content: r409('Email already confirmed'),
  },
  '401': {
    description: 'Token is invalid',
    content: r401('Token no válido o caducado'),
  },
  '302': {
    description: 'Conflict - Email already confirmed with redirection to `{frontend}/login?toast=true` with a 409 status and header `X-Error-Code: EMAIL_ALREADY_CONFIRMED`',
    headers: {
      'X-Error-Code': {
        description: 'Error code indicating email is already confirmed.',
        schema: {
          type: 'string',
          example: 'EMAIL_ALREADY_CONFIRMED',
        },
      },
    },
    content: {},
  },
};

export const changePasswordResponse: ResponsesObject = {
  '200': {
    description: 'Successful update of password',
    content: r200({}),
  },
  '401': {
    description: 'When oldPassword is wrong or inactive',
    content: r401('Wrong old password'),
  },
  '400': {
    description: 'When new password is obsolete',
    content: errorResponse(400, 'Obsolete password', 'BadRequestError'),
  }
};

export const patchUsersIdResponse: ResponsesObject = {
  '200': {
    description: 'User PATCH success',
    content: r200({}),
  },
  '422': {
    description: 'Property protected',
    content: r422(),
  },
  '403': {
    description: 'Unauthorized role',
    content: r403('Access denied'),
  },
};

export const getUsersIdResponse: ResponsesObject = {
  '200': {
    description: 'User model instance',
    content: r200(getJsonSchema(User)),
  },
  '401': {
    description: 'Authorization header',
    content: r401('Authorization header not found.'),
  },
  '404': {
    description: 'User not found',
    content: r404(),
  },
};

export const myselfResponse: ResponsesObject = {
  '200': {
    description: 'User PATCH success',
    content: r200({}),
  },
  '422': {
    description: 'Property protected',
    content: r422(),
  },
  '400': {
    description: 'For an incorrect body',
    content: r400(),
  },
};

export const usersResponse: ResponsesObject = {
  '200': {
    description: 'Array of User instances',
    content: {
      'application/json': {
        schema: paginatedResponse(getModelSchemaRef(User, {includeRelations: true}))
      },
    },
  },
  '401': {
    description: 'Authorization header',
    content: r401('Authorization header not found.'),
  },
  '403': {
    description: 'Unauthorized Role',
    content: r403('Access denied'),
  },
};

export const qUsers: ResponsesObject = {
  '401': {
    description: 'Authorization header',
    content: r401('Authorization header not found.'),
  },
  '200': {
    description: 'Users quantity depending of the filter',
    content: r200(CountSchema),
  },
};

export const whoAmIResponse: ResponsesObject = {
  '200': {
    content: r200({
      type: 'object',
      properties: {
        id: {
          type: 'string',
        },
        isGoogleLogin: {
          type: 'boolean',
        }
      },
    }),
  },
  '401': {
    description: 'Token expired',
    content: r401('Error verifying token : jwt expired'),
  },
  '404': {
    description: 'User not found',
    content: errorResponse(404, 'No se encontró el usuario', 'NotFoundError'),
  },
};

export const deleteUserResponse: ResponsesObject = {
  '400': {
    description: 'invalid id or user not found',
    content: errorResponse(400, 'Error message', 'BadRequestError'),
  },
  '401': {
    description: 'Authorization header',
    content: r401('Authorization header not found.'),
  },
  '403': {
    description: 'Unauthorized Role',
    content: r403('Access denied'),
  },
  '204': {
    description: 'User deleted successfully',
  },
};

export const deleteUserIdentitiesResponse: ResponsesObject = {
  '400': {
    description: 'invelid id or user not found',
    content: errorResponse(400, 'Error message', 'BadRequestError'),
  },
  '401': {
    description: 'Authorization header',
    content: r401('Authorization header not found.'),
  },
  '403': {
    description: 'Unauthorized Role',
    content: r403('Access denied'),
  },
  '204': {
    description: 'User verifications deleted successfully',
  },
};

export const resetUserCredResponse: ResponsesObject = {
  '400': {
    description: 'invalid id',
    content: errorResponse(400, 'Error message', 'BadRequestError'),
  },
  '401': {
    description: 'Authorization header',
    content: r401('Authorization header not found.'),
  },
  '403': {
    description: 'Unauthorized Role',
    content: r403('Access denied'),
  },
  '204': {
    description: 'User credentials reset successfully',
  },
};
