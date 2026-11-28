import {SchemaObject} from 'ajv';
import _ from 'lodash';

export interface NewModel {
  projectId?: string;
  title: string;
  content: string;
  postDate: string;
  videoLink: string;
  tags: string[];
}

export const newSchema = (mandatory: boolean): SchemaObject => ({
  type: 'object',
  required: mandatory ? ['title', 'content', 'postDate', 'tags'] : [],
  additionalProperties: false,
  properties: {
    title: {
      type: 'string',
      maxLength: 64,
    },
    content: {
      type: 'string',
    },
    postDate: {
      type: 'string',
      format: 'date',
    },
    videoLink: {
      type: 'string',
      maxLength: 255,
    },
    tags: {
      type: 'array',
      minItems: 1,
      items: {
        type: 'string',
        maxLength: 64,
      },
    }
  },
})

export const fullNewSchema: SchemaObject = {
  type: 'object',
  required: ['title', 'content', 'postDate', 'tags', 'newFileStorages'],
  properties: {
    ..._.omit(newSchema(true).properties, 'projectId', 'videoLink'),
    postDate: {
      type: 'object'
    },
    newFileStorages: {
      type: 'array',
      minItems: 1
    }
  }
}
