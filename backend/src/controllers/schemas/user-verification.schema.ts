import {SchemaObject} from 'ajv';
import {DocumentType, UserRole} from '../../enums';

export interface RequestVerificationModel {
  name: string;
  lastName: string;
  homeAddress: string;
  countryId: string;
  region?: string;
  phone: string;
  documentType: DocumentType;
  documentNumber: string;
}

export const requestVerificationJsonSchema: SchemaObject = {
  type: 'object',
  required: ['name', 'lastName', 'homeAddress', 'countryId', 'phone', 'documentType', 'documentNumber'],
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
    homeAddress: {
      type: 'string',
      minLength: 5,
      maxLength: 128,
    },
    countryId: {type: 'string', format: 'uuid'},
    region: {type: 'string'},
    phone: {
      type: 'string',
      minLength: 6,
      maxLength: 32,
    },
    documentType: {type: 'string', enum: Object.values(DocumentType)},
    documentNumber: {
      type: 'string',
      minLength: 4,
      maxLength: 16,
    },
  },
}

export interface VerifyUserModel {
  accepted: boolean;
  comment?: string;
}

export const verifyUserJsonSchema: SchemaObject = {
  type: 'object',
  required: ['accepted'],
  additionalProperties: false,
  properties: {
    accepted: {type: 'boolean'},
    comment: {type: 'string', maxLength: 255},
  },
}

export interface UserUpdateRoleModel {
  role: string;
}

export const userUpdateRoleJsonSchema: SchemaObject = {
  type: 'object',
  required: ['role'],
  additionalProperties: false,
  properties: {
    role: {type: 'string', enum: [UserRole.USER, UserRole.ADM]},
  },
}
