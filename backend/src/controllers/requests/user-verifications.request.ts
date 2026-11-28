import {RequestBodyObject} from '@loopback/rest';
import {requestVerificationJsonSchema, userUpdateRoleJsonSchema, verifyUserJsonSchema} from '../schemas/user-verification.schema';

export const RequestVerificationRequest: RequestBodyObject = {
  description: 'Verification request body with user data and document',
  required: true,
  content: {
    'multipart/form-data': {
      'x-parser': 'stream',
      schema: {
        type: 'object',
        properties: {
          userData: requestVerificationJsonSchema,
          backDocument: {
            type: 'string',
            format: 'binary'
          },
          frontDocument: {
            type: 'string',
            format: 'binary'
          },
          selfie: {
            type: 'string',
            format: 'binary'
          },
        }
      }
    }
  }
}


export const validateUserRequest: RequestBodyObject = {
  description: 'Verify this user and comment for rejection',
  required: true,
  content: {
    'application/json': {
      schema: verifyUserJsonSchema
    }
  }
}

export const userUpdateRoleRequest: RequestBodyObject = {
  description: 'Role to change beetwen USER and ADM',
  required: true,
  content: {
    'application/json': {
      schema: userUpdateRoleJsonSchema
    }
  }
}
