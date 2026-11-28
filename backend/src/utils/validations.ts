import {SchemaObject} from '@loopback/rest';
import Ajv from 'ajv';
import addErrors from 'ajv-errors';
import addFormats from 'ajv-formats';

export function isValidUUID(uuid: string): boolean {
  const regex = /^[0-9A-F]{8}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{12}$/i;
  return regex.test(uuid);
}

export function validateDateRange(startDate?: string, endDate?: string) {
  if (!startDate || !endDate) {
    return 'Las fechas son obbligatorias';
  }
  const startDateDate = new Date(startDate).getTime();
  const endDateDate = new Date(endDate).getTime();
  const today = new Date().getTime();

  if (startDateDate < today) {
    return 'La fecha de inicio debe ser posterior a la fecha actual';
  }
  if (startDateDate > endDateDate) {
    return 'La fecha de inicio no puede ser posterior a la fecha de fin';
  }

  return true;
}

export function validateWithSchema(schema: SchemaObject, data: object) {
  const ajv = new Ajv({allErrors: true});
  addFormats(ajv);
  addErrors(ajv);
  const validate = ajv.compile(schema);
  const valid = validate(data);

  return {
    valid,
    errors: validate.errors
  };
}
