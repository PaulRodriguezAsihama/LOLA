import {authenticate} from '@loopback/authentication';
import {authorize} from '@loopback/authorization';
import {inject} from '@loopback/core';
import {del, get, HttpErrors, param, patch, post, requestBody} from '@loopback/rest';
import {UserRole} from '../enums';
import {PolicyRegistry} from '../models';
import {CreatePolicyInput, CreatePolicyVersionInput, PolicyRegistryService} from '../services';

@authenticate('jwt')
@authorize({
  allowedRoles: [UserRole.ADM, UserRole.SUPER],
})
export class PolicyRegistryController {
  constructor(
    @inject('services.PolicyRegistryService')
    private policyRegistryService: PolicyRegistryService,
  ) { }

  @post('/policy-registry', {
    summary: 'Create the first version of a new policy',
    responses: {
      '200': {
        description: 'Policy created',
        content: {'application/json': {schema: {'x-ts-type': PolicyRegistry}}},
      },
    },
  })
  async create(
    @requestBody({
      required: true,
      content: {
        'application/json': {
          schema: {
            type: 'object',
            required: ['policyId', 'name', 'policyType', 'rules'],
            properties: {
              policyId: {type: 'string'},
              name: {type: 'string'},
              description: {type: 'string'},
              policyType: {type: 'string', enum: ['funding', 'collateral', 'fail', 'return', 'access', 'closure']},
              rules: {type: 'object'},
            },
          },
        },
      },
    })
    input: CreatePolicyInput,
  ): Promise<PolicyRegistry> {
    return this.policyRegistryService.create(input);
  }

  @post('/policy-registry/{policyId}/versions', {
    summary: 'Create a new version of an existing policy',
    responses: {
      '200': {
        description: 'New version created',
        content: {'application/json': {schema: {'x-ts-type': PolicyRegistry}}},
      },
    },
  })
  async createVersion(
    @param.path.string('policyId') policyId: string,
    @requestBody({
      required: true,
      content: {
        'application/json': {
          schema: {
            type: 'object',
            required: ['rules'],
            properties: {
              name: {type: 'string'},
              description: {type: 'string'},
              rules: {type: 'object'},
            },
          },
        },
      },
    })
    input: CreatePolicyVersionInput,
  ): Promise<PolicyRegistry> {
    return this.policyRegistryService.createVersion(policyId, input);
  }

  @authenticate.skip()
  @authorize.skip()
  @get('/policy-registry', {
    summary: 'List the latest version of each policy',
    responses: {
      '200': {
        description: 'Array of policies (latest version each)',
        content: {'application/json': {schema: {'x-ts-type': Array}}},
      },
    },
  })
  async listLatest(): Promise<PolicyRegistry[]> {
    return this.policyRegistryService.listLatestPerType();
  }

  @authenticate.skip()
  @authorize.skip()
  @get('/policy-registry/{policyId}', {
    summary: 'Get the latest version of a specific policy',
    responses: {
      '200': {
        description: 'Policy latest version',
        content: {'application/json': {schema: {'x-ts-type': PolicyRegistry}}},
      },
    },
  })
  async getLatest(
    @param.path.string('policyId') policyId: string,
  ): Promise<PolicyRegistry> {
    const policy = await this.policyRegistryService.getLatest(policyId);
    if (!policy) {
      throw new HttpErrors.NotFound(`Policy "${policyId}" not found`);
    }
    return policy;
  }

  @authenticate.skip()
  @authorize.skip()
  @get('/policy-registry/{policyId}/versions/{version}', {
    summary: 'Get a specific version of a policy',
    responses: {
      '200': {
        description: 'Policy specific version',
        content: {'application/json': {schema: {'x-ts-type': PolicyRegistry}}},
      },
    },
  })
  async getVersion(
    @param.path.string('policyId') policyId: string,
    @param.path.number('version') version: number,
  ): Promise<PolicyRegistry> {
    const policy = await this.policyRegistryService.getVersion(policyId, version);
    if (!policy) {
      throw new HttpErrors.NotFound(`Policy "${policyId}" version ${version} not found`);
    }
    return policy;
  }

  @patch('/policy-registry/{policyId}/versions/{version}/deprecate', {
    summary: 'Deprecate a specific version of a policy',
    responses: {
      '204': {description: 'Version deprecated'},
    },
  })
  async deprecateVersion(
    @param.path.string('policyId') policyId: string,
    @param.path.number('version') version: number,
  ): Promise<void> {
    return this.policyRegistryService.deprecate(policyId, version);
  }
}
