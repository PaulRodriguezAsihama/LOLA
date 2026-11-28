import {model, property} from '@loopback/repository';
import {SchemaObject} from '@loopback/rest';
import {UserRole, VerificationState} from '../../enums';
import {User} from '../../models';

;


const email: SchemaObject = {
  type: 'string',
  format: 'email',
};

const password: SchemaObject = {
  type: 'string',
  minLength: 8,
  maxLength: 40,
  pattern: '^[\x21-\x7E]+$'
};

const token: SchemaObject = {
  type: 'string',
  pattern: '^[A-Za-z0-9-_]+\\.[A-Za-z0-9-_]+\\.[A-Za-z0-9-_]*$',
};

const isAdmin: SchemaObject = {
  type: 'boolean',
  default: false,
}

export const NewUserSchema: SchemaObject = {
  type: 'object',
  required: ['email', 'password'],
  additionalProperties: false,
  properties: {
    email,
    password,
    projectId: {type: 'string', format: 'uuid'}
  },
};

export const CredentialsSchema: SchemaObject = {
  type: 'object',
  required: ['email', 'password'],
  additionalProperties: false,
  properties: {
    email,
    password,
    isAdmin,
  },
};

export const ResendEmailSchema: SchemaObject = {
  type: 'object',
  required: ['email'],
  additionalProperties: false,
  properties: {
    email,
    projectId: {type: 'string', format: 'uuid'}
  },
}

export const ChangePasswordScheme: SchemaObject = {
  type: 'object',
  required: ['oldPassword', 'newPassword'],
  additionalProperties: false,
  properties: {
    oldPassword: password,
    newPassword: password,
    isAdmin
  },
};

export const ChangePasswordSchema: SchemaObject = {
  type: 'object',
  required: ['token', 'newPassword'],
  additionalProperties: false,
  properties: {
    token,
    newPassword: password,
    isAdmin,
  },
};

export const OnlyEmailSchema: SchemaObject = {
  type: 'object',
  required: ['email'],
  additionalProperties: false,
  properties: {
    email,
    isAdmin,
    projectId: {type: 'string', format: 'uuid'}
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

export interface NewTestUser {
  email: string;
  password: string;
  role: UserRole;
  emailVerified: boolean;
}

export const NewTestUserSchema: SchemaObject = {
  type: 'object',
  required: ['email', 'password', 'role', 'emailVerified'],
  additionalProperties: false,
  properties: {
    email,
    password,
    role: {type: 'string', enum: Object.values(UserRole)},
    emailVerified: {type: 'boolean'}
  },
};

export interface NewTestUserWithVerification {
  name: string;
  lastName: string;
  email: string;
  password: string;
  role: UserRole;
  emailVerified: boolean;
  blocked: boolean;
  verificationState: VerificationState;
}

export const NewTestUserWithVerificationSchema: SchemaObject = {
  type: 'object',
  required: ['name', 'lastName', 'email', 'password', 'role', 'emailVerified', 'blocked', 'verificationState'],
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
    email,
    password,
    role: {type: 'string', enum: Object.values(UserRole)},
    emailVerified: {type: 'boolean'},
    blocked: {type: 'boolean'},
    verificationState: {type: 'string', enum: Object.values(VerificationState)},
  },
};

@model({
  jsonSchema: {
    additionalProperties: false,
  },
})
export class UserCredentials {
  @property({
    type: 'string',
    requied: true,
  })
  emailOrPhone: string;
  @property({
    type: 'string',
    required: true,
    jsonSchema: {
      minLength: 8,
    },
  })
  password: string;
}

export class NewUserRequest extends User {
  @property({
    type: 'string',
    required: true,
    jsonSchema: {
      minLength: 8,
    },
  })
  password: string;
  projectId?: string;
}

export class CustomEmail {
  @property({
    type: 'string',
    jsonSchema: {
      format: 'email',
      maxLength: 200,
    },
  })
  email: string;
  projectId?: string;
}

export class CustomCredentials extends CustomEmail {
  @property({
    type: 'string',
    jsonSchema: {
      minLength: 8,
    },
  })
  password: string;
}
