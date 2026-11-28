import {RequestBodyObject} from '@loopback/rest';
import {companySchema} from '../schemas/company.schema';

export const PatchCompanyRequest: RequestBodyObject = {
  description: 'Data to update',
  required: true,
  content: {
    'application/json': {
      schema: companySchema
    }
  }
}
