import {authenticate} from '@loopback/authentication';
import {authorize} from '@loopback/authorization';
import {inject} from '@loopback/core';
import {get, HttpErrors, patch, post, param, requestBody} from '@loopback/rest';
import {UserRole} from '../enums';
import {SolanaCollateral} from '../models';
import {
  CollateralState,
  ConfirmDepositInput,
  DepositCollateralInput,
  SolanaCollateralService,
} from '../services';

@authenticate('jwt')
@authorize({
  allowedRoles: [UserRole.ADM, UserRole.SUPER],
})
export class SolanaCollateralController {
  constructor(
    @inject('services.SolanaCollateralService')
    private solanaCollateralService: SolanaCollateralService,
  ) {}

  @post('/solana-collateral/deposit', {
    summary: 'Deposit collateral into a campaign vault',
    responses: {
      '200': {
        description: 'Collateral deposit recorded',
        content: {
          'application/json': {schema: {'x-ts-type': SolanaCollateral}},
        },
      },
    },
  })
  async deposit(
    @requestBody({
      required: true,
      content: {
        'application/json': {
          schema: {
            type: 'object',
            required: ['campaignId', 'depositor', 'amount', 'collateralMint'],
            properties: {
              campaignId: {type: 'string'},
              depositor: {type: 'string'},
              amount: {type: 'number'},
              collateralMint: {type: 'string'},
              metadata: {type: 'object'},
            },
          },
        },
      },
    })
    input: DepositCollateralInput,
  ): Promise<SolanaCollateral> {
    return this.solanaCollateralService.deposit(input);
  }

  @authenticate.skip()
  @authorize.skip()
  @get('/solana-collateral', {
    summary: 'List all collateral deposits',
    responses: {
      '200': {
        description: 'Array of collateral deposits',
        content: {
          'application/json': {schema: {'x-ts-type': Array}},
        },
      },
    },
  })
  async findAll(): Promise<SolanaCollateral[]> {
    return this.solanaCollateralService.findAll();
  }

  @authenticate.skip()
  @authorize.skip()
  @get('/solana-collateral/{depositId}', {
    summary: 'Get a collateral deposit by its deterministic depositId',
    responses: {
      '200': {
        description: 'Collateral deposit',
        content: {
          'application/json': {schema: {'x-ts-type': SolanaCollateral}},
        },
      },
    },
  })
  async getByDepositId(
    @param.path.string('depositId') depositId: string,
  ): Promise<SolanaCollateral> {
    const deposit = await this.solanaCollateralService.getByDepositId(depositId);
    if (!deposit) {
      throw new HttpErrors.NotFound(
        `Collateral deposit "${depositId}" not found`,
      );
    }
    return deposit;
  }

  @authenticate.skip()
  @authorize.skip()
  @get('/solana-collateral/by-campaign/{campaignId}', {
    summary: 'List collateral deposits by campaign',
    responses: {
      '200': {
        description: 'Array of collateral deposits for the campaign',
        content: {
          'application/json': {schema: {'x-ts-type': Array}},
        },
      },
    },
  })
  async getByCampaignId(
    @param.path.string('campaignId') campaignId: string,
  ): Promise<SolanaCollateral[]> {
    return this.solanaCollateralService.getByCampaignId(campaignId);
  }

  @authenticate.skip()
  @authorize.skip()
  @get('/solana-collateral/by-campaign/{campaignId}/total', {
    summary: 'Get total confirmed collateral for a campaign',
    responses: {
      '200': {
        description: 'Total collateral amount',
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                campaignId: {type: 'string'},
                totalCollateral: {type: 'number'},
              },
            },
          },
        },
      },
    },
  })
  async getTotalCollateral(
    @param.path.string('campaignId') campaignId: string,
  ): Promise<{campaignId: string; totalCollateral: number}> {
    const total = await this.solanaCollateralService.getTotalCollateral(campaignId);
    return {campaignId, totalCollateral: total};
  }

  @patch('/solana-collateral/{depositId}/confirm', {
    summary: 'Confirm a pending collateral deposit (after on-chain confirmation)',
    responses: {
      '200': {
        description: 'Deposit confirmed',
        content: {
          'application/json': {schema: {'x-ts-type': SolanaCollateral}},
        },
      },
    },
  })
  async confirmDeposit(
    @param.path.string('depositId') depositId: string,
    @requestBody({
      required: true,
      content: {
        'application/json': {
          schema: {
            type: 'object',
            required: ['txSignature'],
            properties: {
              txSignature: {type: 'string'},
              metadata: {type: 'object'},
            },
          },
        },
      },
    })
    input: ConfirmDepositInput,
  ): Promise<SolanaCollateral> {
    return this.solanaCollateralService.confirmDeposit(depositId, input);
  }

  @patch('/solana-collateral/by-campaign/{campaignId}/release', {
    summary: 'Release all confirmed collateral for a campaign',
    responses: {
      '200': {
        description: 'Collateral released',
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                campaignId: {type: 'string'},
                releasedCount: {type: 'number'},
              },
            },
          },
        },
      },
    },
  })
  async releaseCollateral(
    @param.path.string('campaignId') campaignId: string,
  ): Promise<{campaignId: string; releasedCount: number}> {
    const count = await this.solanaCollateralService.releaseCollateral(campaignId);
    return {campaignId, releasedCount: count};
  }
}
