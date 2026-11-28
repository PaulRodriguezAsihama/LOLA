import {SchemaObject} from 'ajv';

export interface ChannelModel {
  type: string;
  content: string;
}

export const channelSchema: SchemaObject = {
  type: 'object',
  additionalProperties: false,
  properties: {
    type: {
      type: 'string',
      maxLength: 32,
    },
    content: {
      type: 'string',
      minLength: 1,
      maxLength: 255,
    },
  },
  required: ['type', 'content'],
}
