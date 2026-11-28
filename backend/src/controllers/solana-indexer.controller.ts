import {authenticate} from '@loopback/authentication';
import {authorize} from '@loopback/authorization';
import {inject} from '@loopback/core';
import {get, post, requestBody} from '@loopback/rest';
import {UserRole} from '../enums';
import {
  IndexerDashboardSummary,
  IndexerSyncBatchInput,
  IndexerSyncBatchResult,
  SolanaIndexerSyncService,
} from '../services';

@authenticate('jwt')
@authorize({
  allowedRoles: [UserRole.ADM, UserRole.SUPER],
})
export class SolanaIndexerController {
  constructor(
    @inject('services.SolanaIndexerSyncService')
    private solanaIndexerSyncService: SolanaIndexerSyncService,
  ) {}

  @post('/solana-indexer/sync', {
    summary: 'Synchronize on-chain state snapshots into PostgreSQL read models',
    responses: {
      '200': {
        description: 'Synchronization summary for processed items',
        content: {
          'application/json': {
            schema: {
              type: 'object',
            },
          },
        },
      },
    },
  })
  async syncBatch(
    @requestBody({
      required: true,
      content: {
        'application/json': {
          schema: {
            type: 'object',
            required: ['source'],
            properties: {
              source: {type: 'string'},
              slot: {type: 'number'},
              blockTime: {type: 'string', format: 'date-time'},
              transactions: {
                type: 'array',
                items: {
                  type: 'object',
                  required: ['txId', 'status'],
                  properties: {
                    txId: {type: 'string'},
                    status: {
                      type: 'string',
                      enum: ['pending', 'confirmed', 'failed', 'dropped', 'expired'],
                    },
                    signature: {type: 'string'},
                    slot: {type: 'number'},
                    errorType: {
                      type: 'string',
                      enum: [
                        'insufficient_funds',
                        'slot_skipped',
                        'blockhash_expired',
                        'simulation_error',
                        'account_not_found',
                        'invalid_instruction',
                        'account_in_use',
                        'timeout',
                        'unknown',
                      ],
                    },
                    errorMessage: {type: 'string'},
                    metadata: {type: 'object'},
                  },
                },
              },
              campaigns: {
                type: 'array',
                items: {
                  type: 'object',
                  required: ['campaignId', 'state'],
                  properties: {
                    campaignId: {type: 'string'},
                    state: {
                      type: 'string',
                      enum: ['draft', 'active', 'funded', 'closed', 'cancelled'],
                    },
                    metadata: {type: 'object'},
                  },
                },
              },
              investments: {
                type: 'array',
                items: {
                  type: 'object',
                  required: ['investmentId', 'status'],
                  properties: {
                    investmentId: {type: 'string'},
                    status: {
                      type: 'string',
                      enum: ['pending', 'confirmed', 'claimed', 'refunded'],
                    },
                    txSignature: {type: 'string'},
                    returns: {type: 'number'},
                    metadata: {type: 'object'},
                  },
                },
              },
              collaterals: {
                type: 'array',
                items: {
                  type: 'object',
                  required: ['depositId', 'status'],
                  properties: {
                    depositId: {type: 'string'},
                    status: {
                      type: 'string',
                      enum: ['pending', 'confirmed', 'released', 'disputed'],
                    },
                    txSignature: {type: 'string'},
                    metadata: {type: 'object'},
                  },
                },
              },
            },
          },
        },
      },
    })
    input: IndexerSyncBatchInput,
  ): Promise<IndexerSyncBatchResult> {
    return this.solanaIndexerSyncService.syncBatch(input);
  }

  @get('/solana-indexer/summary', {
    summary: 'Get dashboard-focused synchronization summary from PostgreSQL',
    responses: {
      '200': {
        description: 'Aggregated state for campaigns, investments, collaterals, and transactions',
        content: {
          'application/json': {
            schema: {
              type: 'object',
            },
          },
        },
      },
    },
  })
  async getSummary(): Promise<IndexerDashboardSummary> {
    return this.solanaIndexerSyncService.getDashboardSummary();
  }
}
