import {authenticate} from '@loopback/authentication';
import {authorize} from '@loopback/authorization';
import {inject} from '@loopback/core';
import {get, HttpErrors, patch, post, param, requestBody} from '@loopback/rest';
import {UserRole} from '../enums';
import {SolanaTx} from '../models';
import {
  ConfirmTxInput,
  MarkFailedInput,
  RetryTxInput,
  SolanaTxService,
  SubmitTxInput,
  TxState,
} from '../services';

@authenticate('jwt')
@authorize({
  allowedRoles: [UserRole.ADM, UserRole.SUPER],
})
export class SolanaTxController {
  constructor(
    @inject('services.SolanaTxService')
    private solanaTxService: SolanaTxService,
  ) {}

  @post('/solana-tx/submit', {
    summary: 'Submit a new Anchor transaction intent',
    responses: {
      '200': {
        description: 'Transaction record created with pending status',
        content: {
          'application/json': {schema: {'x-ts-type': SolanaTx}},
        },
      },
    },
  })
  async submit(
    @requestBody({
      required: true,
      content: {
        'application/json': {
          schema: {
            type: 'object',
            required: ['type', 'referenceType', 'referenceId'],
            properties: {
              type: {
                type: 'string',
                enum: [
                  'create_project',
                  'create_campaign',
                  'deposit_collateral',
                  'invest',
                  'claim_return',
                  'refund_investment',
                  'release_collateral',
                  'update_state',
                  'custom',
                ],
              },
              referenceType: {type: 'string'},
              referenceId: {type: 'string'},
              maxAttempts: {type: 'number', default: 3},
              metadata: {type: 'object'},
            },
          },
        },
      },
    })
    input: SubmitTxInput,
  ): Promise<SolanaTx> {
    return this.solanaTxService.submit(input);
  }

  @authenticate.skip()
  @authorize.skip()
  @get('/solana-tx', {
    summary: 'List all transactions',
    responses: {
      '200': {
        description: 'Array of Solana transaction records',
        content: {
          'application/json': {schema: {'x-ts-type': Array}},
        },
      },
    },
  })
  async findAll(): Promise<SolanaTx[]> {
    return this.solanaTxService.findAll();
  }

  @authenticate.skip()
  @authorize.skip()
  @get('/solana-tx/{txId}', {
    summary: 'Get a transaction by its deterministic txId',
    responses: {
      '200': {
        description: 'Transaction record',
        content: {
          'application/json': {schema: {'x-ts-type': SolanaTx}},
        },
      },
    },
  })
  async getByTxId(
    @param.path.string('txId') txId: string,
  ): Promise<SolanaTx> {
    const tx = await this.solanaTxService.getByTxId(txId);
    if (!tx) {
      throw new HttpErrors.NotFound(
        `Transaction "${txId}" not found`,
      );
    }
    return tx;
  }

  @authenticate.skip()
  @authorize.skip()
  @get('/solana-tx/by-signature/{signature}', {
    summary: 'Get a transaction by its on-chain signature',
    responses: {
      '200': {
        description: 'Transaction record',
        content: {
          'application/json': {schema: {'x-ts-type': SolanaTx}},
        },
      },
    },
  })
  async getBySignature(
    @param.path.string('signature') signature: string,
  ): Promise<SolanaTx> {
    const tx = await this.solanaTxService.getBySignature(signature);
    if (!tx) {
      throw new HttpErrors.NotFound(
        `Transaction with signature "${signature}" not found`,
      );
    }
    return tx;
  }

  @authenticate.skip()
  @authorize.skip()
  @get('/solana-tx/by-reference/{referenceType}/{referenceId}', {
    summary: 'List transactions by reference (business entity)',
    responses: {
      '200': {
        description: 'Array of transactions for the reference',
        content: {
          'application/json': {schema: {'x-ts-type': Array}},
        },
      },
    },
  })
  async getByReference(
    @param.path.string('referenceType') referenceType: string,
    @param.path.string('referenceId') referenceId: string,
  ): Promise<SolanaTx[]> {
    return this.solanaTxService.getByReference(referenceType, referenceId);
  }

  @authenticate.skip()
  @authorize.skip()
  @get('/solana-tx/pending', {
    summary: 'List all pending (unconfirmed) transactions',
    responses: {
      '200': {
        description: 'Array of pending transactions',
        content: {
          'application/json': {schema: {'x-ts-type': Array}},
        },
      },
    },
  })
  async getPending(): Promise<SolanaTx[]> {
    return this.solanaTxService.getPendingTransactions();
  }

  @authenticate.skip()
  @authorize.skip()
  @get('/solana-tx/retryable', {
    summary: 'List all retryable (failed/dropped/expired) transactions',
    responses: {
      '200': {
        description: 'Array of retryable transactions',
        content: {
          'application/json': {schema: {'x-ts-type': Array}},
        },
      },
    },
  })
  async getRetryable(): Promise<SolanaTx[]> {
    return this.solanaTxService.getRetryableTransactions();
  }

  @patch('/solana-tx/{txId}/confirm', {
    summary: 'Confirm a pending transaction (after on-chain acceptance)',
    responses: {
      '200': {
        description: 'Transaction confirmed',
        content: {
          'application/json': {schema: {'x-ts-type': SolanaTx}},
        },
      },
    },
  })
  async confirm(
    @param.path.string('txId') txId: string,
    @requestBody({
      required: true,
      content: {
        'application/json': {
          schema: {
            type: 'object',
            required: ['signature'],
            properties: {
              signature: {type: 'string'},
              slot: {type: 'number'},
              metadata: {type: 'object'},
            },
          },
        },
      },
    })
    input: ConfirmTxInput,
  ): Promise<SolanaTx> {
    return this.solanaTxService.confirm(txId, input);
  }

  @patch('/solana-tx/{txId}/mark-failed', {
    summary: 'Mark a transaction as failed with error classification',
    responses: {
      '200': {
        description: 'Transaction marked as failed',
        content: {
          'application/json': {schema: {'x-ts-type': SolanaTx}},
        },
      },
    },
  })
  async markFailed(
    @param.path.string('txId') txId: string,
    @requestBody({
      required: true,
      content: {
        'application/json': {
          schema: {
            type: 'object',
            required: ['errorMessage'],
            properties: {
              errorMessage: {type: 'string'},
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
              metadata: {type: 'object'},
            },
          },
        },
      },
    })
    input: MarkFailedInput,
  ): Promise<SolanaTx> {
    return this.solanaTxService.markFailed(txId, input);
  }

  @post('/solana-tx/{txId}/retry', {
    summary: 'Retry a failed/dropped/expired transaction',
    responses: {
      '200': {
        description: 'Transaction reset to pending for retry',
        content: {
          'application/json': {schema: {'x-ts-type': SolanaTx}},
        },
      },
    },
  })
  async retry(
    @param.path.string('txId') txId: string,
    @requestBody({
      required: false,
      content: {
        'application/json': {
          schema: {
            type: 'object',
            properties: {
              signature: {type: 'string'},
              metadata: {type: 'object'},
            },
          },
        },
      },
    })
    input?: RetryTxInput,
  ): Promise<SolanaTx> {
    return this.solanaTxService.retry(txId, input ?? {});
  }

  @authenticate.skip()
  @authorize.skip()
  @get('/solana-tx/{txId}/status', {
    summary: 'Get status summary with retry information',
    responses: {
      '200': {
        description: 'Status summary',
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                txId: {type: 'string'},
                status: {type: 'string'},
                attempts: {type: 'number'},
                maxAttempts: {type: 'number'},
                canRetry: {type: 'boolean'},
                errorType: {type: 'string'},
                errorMessage: {type: 'string'},
              },
            },
          },
        },
      },
    },
  })
  async getStatusSummary(
    @param.path.string('txId') txId: string,
  ): Promise<{
    txId: string;
    status: string;
    attempts: number;
    maxAttempts: number;
    canRetry: boolean;
    errorType?: string;
    errorMessage?: string;
  }> {
    try {
      return await this.solanaTxService.getStatusSummary(txId);
    } catch (error) {
      if (error instanceof Error && error.message.includes('not found')) {
        throw new HttpErrors.NotFound(`Transaction "${txId}" not found`);
      }

      throw error;
    }
  }
}
