import {authenticate} from '@loopback/authentication';
import {authorize} from '@loopback/authorization';
import {inject} from '@loopback/core';
import {get, HttpErrors, patch, post, param, requestBody} from '@loopback/rest';
import {SecurityBindings, UserProfile} from '@loopback/security';
import {UserRole} from '../enums';
import {SolanaCampaign} from '../models';
import {
  CreateSolanaCampaignInput,
  SolanaCampaignService,
  SolanaCampaignState,
  SolanaCampaignLaunchService,
  LaunchPreflightResult,
  LaunchExecutionResult,
} from '../services';

@authenticate('jwt')
@authorize({
  allowedRoles: [UserRole.ADM, UserRole.SUPER],
})
export class SolanaCampaignController {
  constructor(
    @inject('services.SolanaCampaignService')
    private solanaCampaignService: SolanaCampaignService,
    @inject('services.SolanaCampaignLaunchService')
    private solanaCampaignLaunchService: SolanaCampaignLaunchService,
    @inject(SecurityBindings.USER, {optional: true})
    private currentUser?: UserProfile,
  ) {}

  @post('/solana-campaigns', {
    summary: 'Create a new Solana campaign linked to a project',
    responses: {
      '200': {
        description: 'Solana campaign created',
        content: {
          'application/json': {schema: {'x-ts-type': SolanaCampaign}},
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
            required: [
              'projectId',
              'templateId',
              'name',
              'fundingGoal',
              'startDate',
              'endDate',
              'authority',
              'platformId',
            ],
            properties: {
              projectId: {type: 'string'},
              templateId: {type: 'string'},
              name: {type: 'string'},
              description: {type: 'string'},
              fundingGoal: {type: 'number'},
              minFundingGoal: {type: 'number'},
              startDate: {type: 'string', format: 'date-time'},
              endDate: {type: 'string', format: 'date-time'},
              authority: {type: 'string'},
              platformId: {type: 'string'},
              metadata: {type: 'object'},
              collateralAmount: {type: 'number', description: 'On-chain collateral amount in smallest token units'},
              tokenPrice: {type: 'number', description: 'On-chain token price in smallest units (default 1)'},
              collateralMint: {type: 'string', description: 'On-chain collateral token mint address (e.g. USDT)'},
              isTest: {type: 'boolean', description: 'Mark as test/E2E data for cleanup (default: false)'},
            },
          },
        },
      },
    })
    input: CreateSolanaCampaignInput,
  ): Promise<SolanaCampaign> {
    const callerRole = this.currentUser?.role as string | undefined;
    return this.solanaCampaignService.create(input, callerRole);
  }

  @authenticate.skip()
  @authorize.skip()
  @get('/solana-campaigns', {
    summary: 'List all Solana campaigns',
    responses: {
      '200': {
        description: 'Array of Solana campaigns',
        content: {
          'application/json': {schema: {'x-ts-type': Array}},
        },
      },
    },
  })
  async findAll(): Promise<SolanaCampaign[]> {
    return this.solanaCampaignService.findAll();
  }

  @authenticate.skip()
  @authorize.skip()
  @get('/solana-campaigns/{campaignId}', {
    summary: 'Get a Solana campaign by its deterministic campaignId',
    responses: {
      '200': {
        description: 'Solana campaign',
        content: {
          'application/json': {schema: {'x-ts-type': SolanaCampaign}},
        },
      },
    },
  })
  async getByCampaignId(
    @param.path.string('campaignId') campaignId: string,
  ): Promise<SolanaCampaign> {
    const campaign = await this.solanaCampaignService.getByCampaignId(campaignId);
    if (!campaign) {
      throw new HttpErrors.NotFound(
        `Solana campaign "${campaignId}" not found`,
      );
    }
    return campaign;
  }

  @authenticate.skip()
  @authorize.skip()
  @get('/solana-campaigns/by-project/{projectId}', {
    summary: 'List Solana campaigns by project',
    responses: {
      '200': {
        description: 'Array of Solana campaigns for the project',
        content: {
          'application/json': {schema: {'x-ts-type': Array}},
        },
      },
    },
  })
  async findByProjectId(
    @param.path.string('projectId') projectId: string,
  ): Promise<SolanaCampaign[]> {
    return this.solanaCampaignService.findByProjectId(projectId);
  }

  @patch('/solana-campaigns/{campaignId}/state', {
    summary: 'Update the state of a Solana campaign',
    responses: {
      '204': {description: 'State updated'},
    },
  })
  async updateState(
    @param.path.string('campaignId') campaignId: string,
    @requestBody({
      required: true,
      content: {
        'application/json': {
          schema: {
            type: 'object',
            required: ['state'],
            properties: {
              state: {
                type: 'string',
                enum: ['draft', 'collateral_pending', 'active', 'partial_success', 'success', 'settlement_pending', 'settled', 'failed', 'cancelled'],
              },
            },
          },
        },
      },
    })
    body: {state: SolanaCampaignState},
  ): Promise<void> {
    const callerRole = this.currentUser?.role as string | undefined;
    const triggeredBy = this.currentUser?.id as string | undefined;
    try {
      return await this.solanaCampaignService.updateState(campaignId, body.state, callerRole, triggeredBy);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : String(error);
      // Direct transitions to orchestrated states must go through POST /launch
      if (msg.includes('Direct transition to')) {
        throw new HttpErrors.BadRequest(msg);
      }
      if (msg.includes('not found')) {
        throw new HttpErrors.NotFound(msg);
      }
      if (msg.includes('not available')) {
        throw new HttpErrors.ServiceUnavailable(msg);
      }
      if (msg.includes('Unauthorized') || msg.includes('permission')) {
        throw new HttpErrors.Forbidden(msg);
      }
      throw new HttpErrors.BadRequest(msg);
    }
  }

  /**
   * Get launch preflight status for a campaign.
   * Checks on-chain state, collateral, schedule, authority, and balance.
   * Does not modify any state.
   */
  @authenticate.skip()
  @authorize.skip()
  @get('/solana-campaigns/{campaignId}/launch-status', {
    summary: 'Get launch preflight status for a campaign',
    responses: {
      '200': {
        description: 'Launch preflight result',
        content: {'application/json': {schema: {type: 'object'}}},
      },
    },
  })
  async getLaunchStatus(
    @param.path.string('campaignId') campaignId: string,
  ): Promise<LaunchPreflightResult> {
    try {
      return await this.solanaCampaignLaunchService.getLaunchStatus(campaignId);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : String(error);
      if (msg.includes('not found')) {
        throw new HttpErrors.NotFound(msg);
      }
      if (msg.includes('not available')) {
        throw new HttpErrors.ServiceUnavailable(msg);
      }
      throw new HttpErrors.BadRequest(msg);
    }
  }

  /**
   * Execute the full campaign launch sequence:
   * 1. Preflight checks
   * 2. Deposit remaining collateral (if needed)
   * 3. Activate campaign on-chain
   * 4. Verify and reconcile DB state
   */
  @post('/solana-campaigns/{campaignId}/launch', {
    summary: 'Launch a campaign (deposit collateral + activate)',
    responses: {
      '200': {
        description: 'Launch execution result',
        content: {'application/json': {schema: {type: 'object'}}},
      },
    },
  })
  async launchCampaign(
    @param.path.string('campaignId') campaignId: string,
  ): Promise<LaunchExecutionResult> {
    const callerRole = this.currentUser?.role as string | undefined;
    const triggeredBy = this.currentUser?.id as string | undefined;
    try {
      return await this.solanaCampaignLaunchService.launchCampaign(campaignId, callerRole, triggeredBy);
    } catch (error: unknown) {
      if (error instanceof HttpErrors.HttpError) {
        throw error; // already has the right status (e.g. 422 when preflight blocks)
      }
      const msg = error instanceof Error ? error.message : String(error);
      if (msg.includes('not found')) {
        throw new HttpErrors.NotFound(msg);
      }
      if (msg.includes('not available')) {
        throw new HttpErrors.ServiceUnavailable(msg);
      }
      if (msg.includes('Unauthorized') || msg.includes('permission')) {
        throw new HttpErrors.Forbidden(msg);
      }
      throw new HttpErrors.BadRequest(msg);
    }
  }

  /**
   * Synchronize campaign DB state with on-chain state.
   * Useful for manual reconciliation after on-chain events.
   */
  @post('/solana-campaigns/{campaignId}/sync', {
    summary: 'Synchronize campaign state with on-chain',
    responses: {
      '200': {
        description: 'Sync result',
        content: {'application/json': {schema: {type: 'object'}}},
      },
    },
  })
  async syncCampaign(
    @param.path.string('campaignId') campaignId: string,
  ): Promise<{success: boolean; error?: string}> {
    const callerRole = this.currentUser?.role as string | undefined;
    // Allow any authenticated user to trigger sync
    try {
      return await this.solanaCampaignLaunchService.reconcileCampaignState(campaignId);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : String(error);
      throw new HttpErrors.BadRequest(msg);
    }
  }
}
