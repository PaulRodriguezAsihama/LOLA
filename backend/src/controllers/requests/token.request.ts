import {RequestBodyObject} from '@loopback/rest';
import {patchTokenSchema} from '../schemas/token.schema';

export const PatchTokenRequest: RequestBodyObject = {
  description: 'Data to update',
  required: true,
  content: {
    'application/json': {
      schema: patchTokenSchema
    }
  }
}
