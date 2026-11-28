import {SchemaObject} from '@loopback/rest';

const email: SchemaObject = {
  type: 'string',
  format: 'email',
};

const password: SchemaObject = {
  type: 'string',
  minLength: 8,
};

const name: SchemaObject = {
  type: 'string',
  minLength: 8,
};

const token: SchemaObject = {
  type: 'string',
  pattern: '^[A-Za-z0-9-_]+\\.[A-Za-z0-9-_]+\\.[A-Za-z0-9-_]*$',
};

export const NewUserSchema: SchemaObject = {
  type: 'object',
  required: ['email', 'password', 'name'],
  additionalProperties: false,
  properties: {
    email,
    password,
    name,
  },
};

export const CredentialsSchema: SchemaObject = {
  type: 'object',
  required: ['email', 'password'],
  additionalProperties: false,
  properties: {
    email,
    password,
  },
};

export const ChangePasswordScheme: SchemaObject = {
  type: 'object',
  required: ['oldPassword', 'newPassword'],
  additionalProperties: false,
  properties: {
    oldPassword: password,
    newPassword: password,
  },
};
export const ChangePasswordSchema: SchemaObject = {
  type: 'object',
  required: ['token', 'newPassword'],
  additionalProperties: false,
  properties: {
    token,
    newPassword: password,
  },
};

export const OnlyEmailSchema: SchemaObject = {
  type: 'object',
  required: ['email'],
  additionalProperties: false,
  properties: {
    email,
  },
};

export const OnlyTokenSchema: SchemaObject = {
  type: 'object',
  required: ['token'],
  additionalProperties: false,
  properties: {
    token,
  },
};
