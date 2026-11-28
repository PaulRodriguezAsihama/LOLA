import {SchemaObject} from '@loopback/rest';

export interface TestProjectModel {
  ownerId: string;
  startDate?: string;
  endDate?: string;
}

export const testProjectSchema: SchemaObject = {
  type: 'object',
  additionalProperties: false,
  properties: {
    ownerId: {type: 'string', format: 'uuid'},
    startDate: {type: 'string', format: 'date'},
    endDate: {type: 'string', format: 'date'},
  },
  required: ['ownerId'],
}
