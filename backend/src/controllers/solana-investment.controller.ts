import {authenticate} from '@loopback/authentication';
import {authorize} from '@loopback/authorization';
import {inject} from '@loopback/core';
import {get, HttpErrors, patch, post, param, requestBody} from '@loopback/rest';
import {SecurityBindings, UserProfile} from '@loopback/security';
import {UserRole} from '../enums';
import {SolanaInvestment} from '../models';
import {
  ConfirmInvestmentInput,
  CreateInvestmentInput,
  InvestmentState,
  SolanaInvestmentService,
} from '../services';

@authenticate('jwt')
@authorize({
  allowedRoles: [UserRole.ADM, UserRole.SUPER, UserRole.USER],
})
export class SolanaInvestmentController {
  constructor(
    @inject('services.SolanaInvestmentService')
    private solanaInvestmentService: SolanaInvestmentService,
    @inject(SecurityBindings.USER, {optional: true})
    private currentUser?: UserProfile,
  ) {}

  @post('/solana-investments/invest', {
    summary: 'Invest in an active campaign',
    responses: {
      '200': {
        description: 'Investment recorded',
        content: {
          'application/json': {schema: {'x-ts-type': SolanaInvestment}},
        },
      },
    },
  })
  async invest(
    @requestBody({
      required: true,
      content: {
        'application/json': {
          schema: {
            type: 'object',
            required: ['campaignId', 'investor', 'amount', 'tokenMint'],
            properties: {
              campaignId: {type: 'string'},
              investor: {type: 'string'},
              amount: {type: 'number'},
              tokenMint: {type: 'string'},
              metadata: {type: 'object'},
            },
          },
        },
      },
    })
    input: CreateInvestmentInput,
  ): Promise<SolanaInvestment> {
    const callerRole = this.currentUser?.role as string | undefined;
    const triggeredBy = this.currentUser?.id as string | undefined;
    return this.solanaInvestmentService.invest(input, callerRole, triggeredBy);
  }

  @authenticate.skip()
  @authorize.skip()
  @get('/solana-investments', {
    summary: 'List all investments',
    responses: {
      '200': {
        description: 'Array of investments',
        content: {
          'application/json': {schema: {'x-ts-type': Array}},
        },
      },
    },
  })
  async findAll(): Promise<SolanaInvestment[]> {
    return this.solanaInvestmentService.findAll();
  }

  @authenticate.skip()
  @authorize.skip()
  @get('/solana-investments/{investmentId}', {
    summary: 'Get an investment by its deterministic investmentId',
    responses: {
      '200': {
        description: 'Investment',
        content: {
          'application/json': {schema: {'x-ts-type': SolanaInvestment}},
        },
      },
    },
  })
  async getByInvestmentId(
    @param.path.string('investmentId') investmentId: string,
  ): Promise<SolanaInvestment> {
    const investment = await this.solanaInvestmentService.getByInvestmentId(investmentId);
    if (!investment) {
      throw new HttpErrors.NotFound(
        `Investment "${investmentId}" not found`,
      );
    }
    return investment;
  }

  @authenticate.skip()
  @authorize.skip()
  @get('/solana-investments/by-campaign/{campaignId}', {
    summary: 'List investments by campaign',
    responses: {
      '200': {
        description: 'Array of investments for the campaign',
        content: {
          'application/json': {schema: {'x-ts-type': Array}},
        },
      },
    },
  })
  async getByCampaignId(
    @param.path.string('campaignId') campaignId: string,
  ): Promise<SolanaInvestment[]> {
    return this.solanaInvestmentService.getByCampaignId(campaignId);
  }

  @authenticate.skip()
  @authorize.skip()
  @get('/solana-investments/by-investor/{investor}', {
    summary: 'List investments by investor wallet',
    responses: {
      '200': {
        description: 'Array of investments for the investor',
        content: {
          'application/json': {schema: {'x-ts-type': Array}},
        },
      },
    },
  })
  async getByInvestor(
    @param.path.string('investor') investor: string,
  ): Promise<SolanaInvestment[]> {
    return this.solanaInvestmentService.getByInvestor(investor);
  }

  @authenticate.skip()
  @authorize.skip()
  @get('/solana-investments/by-campaign/{campaignId}/total', {
    summary: 'Get total confirmed investment amount for a campaign',
    responses: {
      '200': {
        description: 'Total invested amount',
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                campaignId: {type: 'string'},
                totalInvested: {type: 'number'},
              },
            },
          },
        },
      },
    },
  })
  async getTotalInvested(
    @param.path.string('campaignId') campaignId: string,
  ): Promise<{campaignId: string; totalInvested: number}> {
    const total = await this.solanaInvestmentService.getTotalInvested(campaignId);
    return {campaignId, totalInvested: total};
  }

  @authorize({
    allowedRoles: [UserRole.ADM, UserRole.SUPER, UserRole.USER],
  })
  @post('/solana-investments/build-tx', {
    summary: 'Build an unsigned invest transaction for the investor to sign with their wallet',
    responses: {
      '200': {
        description: 'Base64-encoded serialized Transaction',
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                txData: {type: 'string', description: 'Base64-encoded Transaction (not signed)'},
              },
            },
          },
        },
      },
    },
  })
  async buildInvestTx(
    @requestBody({
      required: true,
      content: {
        'application/json': {
          schema: {
            type: 'object',
            required: ['campaignId', 'investor', 'amount', 'tokenMint'],
            properties: {
              campaignId: {type: 'string'},
              investor: {type: 'string'},
              amount: {type: 'number'},
              tokenMint: {type: 'string'},
            },
          },
        },
      },
    })
    input: {campaignId: string; investor: string; amount: number; tokenMint: string},
  ): Promise<{txData: string}> {
    const txData = await this.solanaInvestmentService.buildInvestTx(
      input.campaignId,
      input.investor,
      input.amount,
      input.tokenMint,
    );
    return {txData};
  }

  @authorize({
    allowedRoles: [UserRole.ADM, UserRole.SUPER],
  })
  @patch('/solana-investments/{investmentId}/confirm', {
    summary: 'Confirm a pending investment (after on-chain confirmation)',
    responses: {
      '200': {
        description: 'Investment confirmed',
        content: {
          'application/json': {schema: {'x-ts-type': SolanaInvestment}},
        },
      },
    },
  })
  async confirmInvestment(
    @param.path.string('investmentId') investmentId: string,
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
    input: ConfirmInvestmentInput,
  ): Promise<SolanaInvestment> {
    const callerRole = this.currentUser?.role as string | undefined;
    const triggeredBy = this.currentUser?.id as string | undefined;
    return this.solanaInvestmentService.confirmInvestment(investmentId, input, callerRole, triggeredBy);
  }

  @authorize({
    allowedRoles: [UserRole.ADM, UserRole.SUPER],
  })
  @post('/solana-investments/by-campaign/{campaignId}/calculate-returns', {
    summary: 'Calculate returns for all confirmed investments in a campaign',
    responses: {
      '200': {
        description: 'Returns calculated',
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                campaignId: {type: 'string'},
                updatedCount: {type: 'number'},
              },
            },
          },
        },
      },
    },
  })
  async calculateReturns(
    @param.path.string('campaignId') campaignId: string,
    @requestBody({
      required: false,
      content: {
        'application/json': {
          schema: {
            type: 'object',
            properties: {
              returnRateBps: {type: 'number', description: 'Return rate in basis points (default: 1500 = 15%)'},
            },
          },
        },
      },
    })
    body?: {returnRateBps?: number},
  ): Promise<{campaignId: string; updatedCount: number}> {
    const callerRole = this.currentUser?.role as string | undefined;
    const triggeredBy = this.currentUser?.id as string | undefined;
    const count = await this.solanaInvestmentService.calculateReturns(
      campaignId,
      body?.returnRateBps,
      callerRole,
      triggeredBy,
    );
    return {campaignId, updatedCount: count};
  }

  @patch('/solana-investments/{investmentId}/claim', {
    summary: 'Claim return for a confirmed investment',
    responses: {
      '200': {
        description: 'Return claimed',
        content: {
          'application/json': {schema: {'x-ts-type': SolanaInvestment}},
        },
      },
    },
  })
  async claimReturn(
    @param.path.string('investmentId') investmentId: string,
    @requestBody({
      required: false,
      content: {
        'application/json': {
          schema: {
            type: 'object',
            properties: {
              txSignature: {type: 'string'},
              metadata: {type: 'object'},
            },
          },
        },
      },
    })
    input?: {txSignature?: string; metadata?: object},
  ): Promise<SolanaInvestment> {
    const callerRole = this.currentUser?.role as string | undefined;
    const triggeredBy = this.currentUser?.id as string | undefined;
    return this.solanaInvestmentService.claimReturn(investmentId, input ?? {}, callerRole, triggeredBy);
  }

  @authorize({
    allowedRoles: [UserRole.ADM, UserRole.SUPER],
  })
  @patch('/solana-investments/{investmentId}/refund', {
    summary: 'Refund an investment (when campaign fails or is cancelled)',
    responses: {
      '200': {
        description: 'Investment refunded',
        content: {
          'application/json': {schema: {'x-ts-type': SolanaInvestment}},
        },
      },
    },
  })
  async refundInvestment(
    @param.path.string('investmentId') investmentId: string,
  ): Promise<SolanaInvestment> {
    const callerRole = this.currentUser?.role as string | undefined;
    const triggeredBy = this.currentUser?.id as string | undefined;
    return this.solanaInvestmentService.refundInvestment(investmentId, callerRole, triggeredBy);
  }
}
