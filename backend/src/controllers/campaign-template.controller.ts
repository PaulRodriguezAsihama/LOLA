import {authenticate} from '@loopback/authentication';
import {authorize} from '@loopback/authorization';
import {inject} from '@loopback/core';
import {get, HttpErrors, param, patch, post, requestBody} from '@loopback/rest';
import {UserRole} from '../enums';
import {CampaignTemplate} from '../models';
import {
  CampaignTemplateService,
  CreateCampaignTemplateInput,
  CreateCampaignTemplateVersionInput,
} from '../services';

@authenticate('jwt')
@authorize({
  allowedRoles: [UserRole.ADM, UserRole.SUPER],
})
export class CampaignTemplateController {
  constructor(
    @inject('services.CampaignTemplateService')
    private campaignTemplateService: CampaignTemplateService,
  ) {}

  @post('/campaign-templates', {
    summary: 'Create the first version of a new campaign template',
    responses: {
      '200': {
        description: 'Campaign template created',
        content: {
          'application/json': {schema: {'x-ts-type': CampaignTemplate}},
        },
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
            required: ['templateId', 'name', 'campaignType', 'configuration'],
            properties: {
              templateId: {type: 'string'},
              name: {type: 'string'},
              description: {type: 'string'},
              campaignType: {
                type: 'string',
                enum: ['equity', 'debt', 'donation', 'reward', 'retirement'],
              },
              configuration: {type: 'object'},
              policyBindings: {type: 'object'},
              metadata: {type: 'object'},
            },
          },
        },
      },
    })
    input: CreateCampaignTemplateInput,
  ): Promise<CampaignTemplate> {
    return this.campaignTemplateService.create(input);
  }

  @post('/campaign-templates/{templateId}/versions', {
    summary: 'Create a new version of an existing campaign template',
    responses: {
      '200': {
        description: 'New version created',
        content: {
          'application/json': {schema: {'x-ts-type': CampaignTemplate}},
        },
      },
    },
  })
  async createVersion(
    @param.path.string('templateId') templateId: string,
    @requestBody({
      required: true,
      content: {
        'application/json': {
          schema: {
            type: 'object',
            required: ['configuration'],
            properties: {
              name: {type: 'string'},
              description: {type: 'string'},
              configuration: {type: 'object'},
              policyBindings: {type: 'object'},
              metadata: {type: 'object'},
            },
          },
        },
      },
    })
    input: CreateCampaignTemplateVersionInput,
  ): Promise<CampaignTemplate> {
    return this.campaignTemplateService.createVersion(templateId, input);
  }

  @authenticate.skip()
  @authorize.skip()
  @get('/campaign-templates', {
    summary: 'List the latest version of each campaign template',
    responses: {
      '200': {
        description: 'Array of campaign templates (latest version each)',
        content: {
          'application/json': {schema: {'x-ts-type': Array}},
        },
      },
    },
  })
  async listLatest(): Promise<CampaignTemplate[]> {
    return this.campaignTemplateService.listLatest();
  }

  @authenticate.skip()
  @authorize.skip()
  @get('/campaign-templates/{templateId}', {
    summary: 'Get the latest version of a specific campaign template',
    responses: {
      '200': {
        description: 'Campaign template latest version',
        content: {
          'application/json': {schema: {'x-ts-type': CampaignTemplate}},
        },
      },
    },
  })
  async getLatest(
    @param.path.string('templateId') templateId: string,
  ): Promise<CampaignTemplate> {
    const template = await this.campaignTemplateService.getLatest(templateId);
    if (!template) {
      throw new HttpErrors.NotFound(
        `Campaign template "${templateId}" not found`,
      );
    }
    return template;
  }

  @authenticate.skip()
  @authorize.skip()
  @get('/campaign-templates/{templateId}/versions/{version}', {
    summary: 'Get a specific version of a campaign template',
    responses: {
      '200': {
        description: 'Campaign template specific version',
        content: {
          'application/json': {schema: {'x-ts-type': CampaignTemplate}},
        },
      },
    },
  })
  async getVersion(
    @param.path.string('templateId') templateId: string,
    @param.path.number('version') version: number,
  ): Promise<CampaignTemplate> {
    const template = await this.campaignTemplateService.getVersion(
      templateId,
      version,
    );
    if (!template) {
      throw new HttpErrors.NotFound(
        `Campaign template "${templateId}" version ${version} not found`,
      );
    }
    return template;
  }

  @patch('/campaign-templates/{templateId}/versions/{version}/deprecate', {
    summary: 'Deprecate a specific version of a campaign template',
    responses: {
      '204': {description: 'Version deprecated'},
    },
  })
  async deprecateVersion(
    @param.path.string('templateId') templateId: string,
    @param.path.number('version') version: number,
  ): Promise<void> {
    return this.campaignTemplateService.deprecate(templateId, version);
  }
}
