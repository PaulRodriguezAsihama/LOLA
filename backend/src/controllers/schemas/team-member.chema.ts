import {SchemaObject} from 'ajv';
import {ChannelModel, channelSchema} from './channel.schema';

export interface NewTeamMemberModel {
  name: string;
  lastName: string;
  email: string;
  position: string;
  experience: string;
  channels: ChannelModel[];
}

export const newTeamMemberSchema: SchemaObject = {
  type: 'object',
  required: ['name', 'lastName', 'email', 'position', 'experience', 'channels'],
  additionalProperties: false,
  properties: {
    name: {
      type: 'string',
      pattern: "^[ÁÉÍÓÚáéíóúñÑA-Za-z ]+$",
      minLength: 3,
      maxLength: 64,
    },
    lastName: {
      type: 'string',
      pattern: "^[ÁÉÍÓÚáéíóúñÑA-Za-z ]+$",
      minLength: 3,
      maxLength: 64,
    },
    email: {
      type: 'string',
      format: 'email',
    },
    position: {
      type: 'string',
      maxLength: 64,
    },
    experience: {
      type: 'string',
      maxLength: 255,
    },
    channels: {
      type: 'array',
      items: channelSchema,
    },
  },
}

export interface SelectTeamMemberModel {
  userId: string;
  position: string;
  experience: string;
  channels: ChannelModel[];
}

export const selectTeamMemberSchema: SchemaObject = {
  type: 'object',
  required: ['userId', 'position', 'experience', 'channels'],
  additionalProperties: false,
  properties: {
    userId: {
      type: 'string',
      format: 'uuid',
    },
    position: {
      type: 'string',
      maxLength: 64,
    },
    experience: {
      type: 'string',
      maxLength: 255,
    },
    channels: {
      type: 'array',
      items: channelSchema,
    },
  },
}

export const updateSelectTeamMemberSchema: SchemaObject = {
  type: 'object',
  required: ['position', 'experience', 'channels'],
  additionalProperties: false,
  properties: {
    position: {
      type: 'string',
      maxLength: 64,
    },
    experience: {
      type: 'string',
      maxLength: 255,
    },
    channels: {
      type: 'array',
      items: channelSchema,
    },
  },
}
