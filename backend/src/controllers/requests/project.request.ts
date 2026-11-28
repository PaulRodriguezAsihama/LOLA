import {RequestBodyObject} from '@loopback/rest';
import {updateProjectSchema} from '../schemas/project.schema';

export const PatchProjectRequest: RequestBodyObject = {
  description: 'Data to update',
  required: true,
  content: {
    'application/json': {
      schema: updateProjectSchema
    }
  }
}
