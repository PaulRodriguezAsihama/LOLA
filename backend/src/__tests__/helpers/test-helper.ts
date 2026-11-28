import {ResponsesObject} from '@loopback/rest';
import {Client, createRestAppClient, expect, givenHttpServerConfig, supertest} from '@loopback/testlab';
import Ajv from 'ajv';
import {CattleTokenApplication} from '../..';

export async function setupApplication(): Promise<AppWithClient> {
  const restConfig = givenHttpServerConfig({
    // Customize the server configuration here.
    // Empty values (undefined, '') will be ignored by the helper.
    //
    // host: process.env.HOST,
    // port: +process.env.PORT,
  });

  const app = new CattleTokenApplication({
    rest: restConfig,
  });

  await app.boot();
  app.bind('services.EmailService').to({publish: async () => {}});
  await app.start();

  const client = createRestAppClient(app);

  return {app, client};
}

export interface AppWithClient {
  app: CattleTokenApplication;
  client: Client;
}

export function errorResponseBody(response: ResponsesObject, code: number) {
  return {error: response[code].content['application/json'].example};
}
export function responseBody(response: ResponsesObject, code: number) {
  return response[code].content['application/json'].example;
}

export async function validateResponseSchema(contentToValidate: Object, response: ResponsesObject, code: number) {
  const ajv = new Ajv();
  ajv.addFormat('date-time', {
    validate: (dateTimeString: string) => {
      return !isNaN(Date.parse(dateTimeString));
    },
  });

  ajv.addFormat('email', {
    type: 'string',
    validate: email => {
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    },
  });
  const validate = ajv.compile(response[code].content['application/json'].example);
  const valid = validate(contentToValidate);
  if (!valid) {
    throw new Error(`Schema validation errors: ${JSON.stringify(validate.errors)}`);
  }
  return valid;
}


export function validatePaginated(response: supertest.Response) {
  expect(response.body).not.be.null();
  expect(response.body).to.have.properties('count', 'data', 'pageSize');
}
