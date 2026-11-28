import {authenticate} from '@loopback/authentication';
import {authorize} from '@loopback/authorization';
import {inject} from '@loopback/core';
import {get, HttpErrors, post, requestBody} from '@loopback/rest';
import {UserRole} from '../enums';
import {PlatformRegistry} from '../models';
import {InitializePlatformRegistryInput, PlatformRegistryService} from '../services';

@authenticate('jwt')
@authorize({
  allowedRoles: [UserRole.ADM, UserRole.SUPER]
})
export class PlatformRegistryController {
  constructor(
    @inject('services.PlatformRegistryService')
    private platformRegistryService: PlatformRegistryService,
  ) { }

  @post('/platform-registry/initialize', {
    summary: 'Initialize global platform defaults for Solana multi-project operation',
    responses: {
      '200': {
        description: 'Platform registry initialized or existing registry returned',
        content: {'application/json': {schema: {'x-ts-type': PlatformRegistry}}},
      },
    },
  })
  async initialize(
    @requestBody({
      required: true,
      content: {
        'application/json': {
          schema: {
            type: 'object',
            required: ['governanceAuthority', 'operationsAuthority', 'treasuryAuthority'],
            properties: {
              platformId: {type: 'string'},
              governanceAuthority: {type: 'string'},
              operationsAuthority: {type: 'string'},
              treasuryAuthority: {type: 'string'},
              defaultTokenProgram: {type: 'string'},
              defaultCollateralMint: {type: 'string'},
              defaultSoftCapBps: {type: 'number'},
              defaultHardCapBps: {type: 'number'},
              defaultInvestmentMode: {type: 'string', enum: ['public', 'whitelist']},
              defaultFailPolicy: {type: 'string'},
              platformState: {type: 'string', enum: ['active', 'paused', 'maintenance']},
              policyVersion: {type: 'number'},
            },
          },
        },
      },
    })
    payload: InitializePlatformRegistryInput,
  ): Promise<PlatformRegistry> {
    if (!payload.governanceAuthority?.trim()) {
      throw new HttpErrors.UnprocessableEntity('governanceAuthority is required');
    }

    if (!payload.operationsAuthority?.trim()) {
      throw new HttpErrors.UnprocessableEntity('operationsAuthority is required');
    }

    if (!payload.treasuryAuthority?.trim()) {
      throw new HttpErrors.UnprocessableEntity('treasuryAuthority is required');
    }

    return this.platformRegistryService.initialize(payload);
  }

  @get('/platform-registry', {
    summary: 'Get the current platform registry defaults',
    responses: {
      '200': {
        description: 'Current platform registry',
        content: {'application/json': {schema: {'x-ts-type': PlatformRegistry}}},
      },
    },
  })
  async getCurrent(): Promise<PlatformRegistry> {
    const registry = await this.platformRegistryService.getCurrent();
    if (!registry) {
      throw new HttpErrors.NotFound('Platform registry has not been initialized yet');
    }

    return registry;
  }
}
