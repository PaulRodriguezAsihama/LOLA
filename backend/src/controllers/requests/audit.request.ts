import {RequestBodyObject} from '@loopback/rest';
import {auditSchema} from '../schemas/audit.schema';

export const NewAuditRequest: RequestBodyObject = {
  description: 'New audit with link and file',
  required: true,
  content: {
    'multipart/form-data': {
      'x-parser': 'stream',
      schema: {
        type: 'object',
        properties: {
          auditData: auditSchema,
          auditImage: {
            type: 'string',
            format: 'binary'
          },
        }
      }
    }
  }
}
