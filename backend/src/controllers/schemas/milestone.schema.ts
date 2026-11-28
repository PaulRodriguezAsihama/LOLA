import {SchemaObject} from 'ajv';

export interface MilestoneModel {
  targetDate: string;
  description: string;
}

export const milestoneSchema = (required: boolean): SchemaObject => ({
  type: 'object',
  additionalProperties: false,
  properties: {
    targetDate: {
      type: 'string',
      format: 'date',
    },
    description: {
      type: 'string',
      maxLength: 64,
    },
  },
  ...(required ? {required: ['targetDate', 'description']} : {}),
})
