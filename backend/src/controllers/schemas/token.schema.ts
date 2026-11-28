import {SchemaObject} from 'ajv';

export interface PatchTokenModel {
  name?: string;
  ticker?: string;
  supply?: number;
  price?: number;
  decimalAmount?: number;
  burnable?: boolean;
}

export const patchTokenSchema: SchemaObject = {
  type: 'object',
  additionalProperties: false,
  properties: {
    name: {type: 'string', maxLength: 64},
    ticker: {type: 'string', maxLength: 64},
    supply: {type: 'number', minimum: 100, maximum: 100000000, multipleOf: 0.01},
    price: {type: 'number', maximum: 10000},
    decimalAmount: {type: 'number', minimum: 0},
    burnable: {type: 'boolean'},
  },
}

export const fullTokenSchema: SchemaObject = {
  type: 'object',
  properties: {
    name: {type: 'string', maxLength: 64, errorMessage: 'El nombre del token es obligatorio', },
    ticker: {type: 'string', maxLength: 64, errorMessage: 'El ticker es obligatorio', },
    supply: {type: 'number', errorMessage: 'El total supply del token es obligatorio', },
    price: {type: 'number', errorMessage: 'El precio del token es obligatorio', },
    decimalAmount: {type: 'number', errorMessage: 'La cantidad de decimales del token es obligatoria', },
    burnable: {type: 'boolean', errorMessage: 'El burnable del token es obligatorio', },
  },
  required: ['name', 'ticker', 'supply', 'price', 'decimalAmount', 'burnable'],
}
