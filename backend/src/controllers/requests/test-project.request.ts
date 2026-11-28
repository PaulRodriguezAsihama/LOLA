import {RequestBodyObject} from '@loopback/rest';
import {testProjectSchema} from '../schemas/test-project.schema';

export const NewTestProjectRequest: RequestBodyObject = {
  description: 'Data to update',
  required: true,
  content: {
    'application/json': {
      schema: testProjectSchema
    }
  }
}
