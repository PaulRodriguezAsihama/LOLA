import {SchemaObject} from 'ajv';

export interface LocationModel {
  lat: number;
  lng: number;
  address?: string;
}

export const locationSchema: SchemaObject = {
  type: 'object',
  additionalProperties: false,
  properties: {
    lat: {
      type: 'number',
      minimum: -90,
      maximum: 90,
    },
    lng: {
      type: 'number',
      minimum: -180,
      maximum: 180,
    },
    address: {
      type: 'string',
      maxLength: 255,
    },
  },
  required: ['lat', 'lng'],
}
