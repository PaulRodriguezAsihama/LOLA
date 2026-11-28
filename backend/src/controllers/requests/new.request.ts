import {RequestBodyObject} from '@loopback/rest';
import {newSchema} from '../schemas/new.schema';

export const DraftNewRequest: RequestBodyObject = {
  description: 'Draft new with project id',
  content: {
    'application/json': {
      schema: {
        type: 'object',
        properties: {
          projectId: {
            type: 'string',
            format: 'uuid',
          },
        }
      }
    }
  }
}

export const NewNewRequest = (mandatory: boolean): RequestBodyObject => ({
  description: 'New new with content and file',
  required: true,
  content: {
    'multipart/form-data': {
      'x-parser': 'stream',
      schema: {
        type: 'object',
        properties: {
          newData: newSchema(mandatory),
          newImage: {
            type: 'string',
            format: 'binary'
          },
        }
      }
    }
  }
});
