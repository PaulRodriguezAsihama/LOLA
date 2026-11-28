import {authenticate} from '@loopback/authentication';
import {authorize} from '@loopback/authorization';
import {inject} from '@loopback/core';
import {get, HttpErrors, patch, post, param, requestBody} from '@loopback/rest';
import {SecurityBindings, UserProfile} from '@loopback/security';
import {UserRole} from '../enums';
import {SolanaProject} from '../models';
import {
  CreateSolanaProjectInput,
  SolanaProjectService,
  SolanaProjectStatus,
  SolanaMintService,
} from '../services';

@authenticate('jwt')
@authorize({
  allowedRoles: [UserRole.ADM, UserRole.SUPER],
})
export class SolanaProjectController {
  constructor(
    @inject('services.SolanaProjectService')
    private solanaProjectService: SolanaProjectService,
    @inject('services.SolanaMintService')
    private solanaMintService: SolanaMintService,
    @inject(SecurityBindings.USER, {optional: true})
    private currentUser?: UserProfile,
  ) {}

  @post('/solana-projects', {
    summary: 'Create a new Solana project with its mint',
    responses: {
      '200': {
        description: 'Solana project created',
        content: {
          'application/json': {schema: {'x-ts-type': SolanaProject}},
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
            required: ['name', 'symbol', 'supply', 'authority', 'platformId'],
            properties: {
              name: {type: 'string'},
              symbol: {type: 'string'},
              supply: {type: 'number'},
              decimals: {type: 'number'},
              authority: {type: 'string'},
              platformId: {type: 'string'},
              metadata: {type: 'object'},
              tokenPrice: {type: 'number', description: 'On-chain token price in smallest units (default 1)'},
              collateralMint: {type: 'string', description: 'On-chain collateral token mint address (e.g. USDT)'},
              uri: {type: 'string', description: 'On-chain project metadata URI'},
            },
          },
        },
      },
    })
    input: CreateSolanaProjectInput,
  ): Promise<SolanaProject> {
    return this.solanaProjectService.create(input);
  }

  @authenticate.skip()
  @authorize.skip()
  @get('/solana-projects', {
    summary: 'List all Solana projects',
    responses: {
      '200': {
        description: 'Array of Solana projects',
        content: {
          'application/json': {schema: {'x-ts-type': Array}},
        },
      },
    },
  })
  async findAll(): Promise<SolanaProject[]> {
    return this.solanaProjectService.findAll();
  }

  @authenticate.skip()
  @authorize.skip()
  @get('/solana-projects/{projectId}', {
    summary: 'Get a Solana project by its deterministic projectId',
    responses: {
      '200': {
        description: 'Solana project',
        content: {
          'application/json': {schema: {'x-ts-type': SolanaProject}},
        },
      },
    },
  })
  async getByProjectId(
    @param.path.string('projectId') projectId: string,
  ): Promise<SolanaProject> {
    const project = await this.solanaProjectService.getByProjectId(projectId);
    if (!project) {
      throw new HttpErrors.NotFound(
        `Solana project "${projectId}" not found`,
      );
    }
    return project;
  }

  @patch('/solana-projects/{projectId}/status', {
    summary: 'Update the status of a Solana project',
    responses: {
      '204': {description: 'Status updated'},
    },
  })
  async updateStatus(
    @param.path.string('projectId') projectId: string,
    @requestBody({
      required: true,
      content: {
        'application/json': {
          schema: {
            type: 'object',
            required: ['status'],
            properties: {
              status: {
                type: 'string',
                enum: ['active', 'paused', 'closed'],
              },
            },
          },
        },
      },
    })
    body: {status: SolanaProjectStatus},
  ): Promise<void> {
    const callerRole = this.currentUser?.role as string | undefined;
    const triggeredBy = this.currentUser?.id as string | undefined;
    return this.solanaProjectService.updateStatus(projectId, body.status, callerRole, triggeredBy);
  }

  /**
   * Build an UNSIGNED transaction that creates the project's real SPL mint.
   * The admin's wallet (Phantom) signs and submits it — the backend never
   * holds the mint keypair.
   */
  @post('/solana-projects/{projectId}/build-mint-tx', {
    summary: 'Build an unsigned mint-creation transaction (signed client-side by Phantom)',
    responses: {
      '200': {
        description: 'Base64-encoded unsigned transaction',
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                txData: {type: 'string'},
                mint: {type: 'string'},
                authority: {type: 'string'},
                decimals: {type: 'number'},
                supplyRaw: {type: 'string'},
              },
            },
          },
        },
      },
    },
  })
  async buildMintTx(
    @param.path.string('projectId') projectId: string,
    @requestBody({
      required: true,
      content: {
        'application/json': {
          schema: {
            type: 'object',
            required: ['mintAddress', 'authority', 'decimals', 'supplyRaw'],
            properties: {
              mintAddress: {type: 'string', description: 'base58 mint public key generated client-side'},
              authority: {type: 'string', description: 'Wallet that signs and holds the supply'},
              decimals: {type: 'number', description: 'Token decimals (0-9)'},
              supplyRaw: {
                type: 'string',
                description: 'Supply in smallest units as an integer string',
              },
            },
          },
        },
      },
    })
    body: {mintAddress: string; authority: string; decimals: number; supplyRaw: string},
  ): Promise<{
    txData: string;
    mint: string;
    authority: string;
    decimals: number;
    supplyRaw: string;
  }> {
    return this.solanaMintService.buildMintTx({projectId, ...body});
  }

  /**
   * Record the on-chain mint after the admin's wallet confirmed the transaction.
   */
  @post('/solana-projects/{projectId}/confirm-mint', {
    summary: 'Persist the on-chain mint address and signature for a project',
    responses: {
      '200': {description: 'Project with its on-chain mint recorded'},
    },
  })
  async confirmMint(
    @param.path.string('projectId') projectId: string,
    @requestBody({
      required: true,
      content: {
        'application/json': {
          schema: {
            type: 'object',
            required: ['mint', 'txSignature'],
            properties: {
              mint: {type: 'string'},
              txSignature: {type: 'string'},
              mintAuthority: {type: 'string'},
            },
          },
        },
      },
    })
    body: {mint: string; txSignature: string; mintAuthority?: string},
  ): Promise<SolanaProject> {
    return this.solanaMintService.confirmMint(projectId, body);
  }
}
