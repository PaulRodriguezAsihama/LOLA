import {SchemaObject} from 'ajv';

export interface AuditModel {
  link: string;
}

export const auditSchema: SchemaObject = {
  type: 'object',
  required: ['link'],
  additionalProperties: false,
  properties: {
    link: {
      type: 'string',
      maxLength: 255,
    },
  },
}
