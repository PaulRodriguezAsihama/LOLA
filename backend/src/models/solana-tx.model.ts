import {model, property} from '@loopback/repository';
import {TimeStamp} from './time-stamp.model';

/**
 * Solana transaction types that the platform can submit.
 * Each type corresponds to a specific on-chain instruction.
 */
export const TX_TYPES = [
  'create_project',
  'create_campaign',
  'deposit_collateral',
  'invest',
  'claim_return',
  'refund_investment',
  'release_collateral',
  'update_state',
  'custom',
] as const;
export type TxType = typeof TX_TYPES[number];

/**
 * Solana transaction lifecycle states.
 * - pending: transaction submitted, awaiting first confirmation
 * - confirmed: transaction confirmed on-chain
 * - failed: transaction failed with a classified error
 * - dropped: transaction dropped from the mempool
 * - expired: blockhash expired before confirmation
 */
export const TX_STATES = ['pending', 'confirmed', 'failed', 'dropped', 'expired'] as const;
export type TxState = typeof TX_STATES[number];

/**
 * Classified error types for failed Solana transactions.
 */
export const TX_ERROR_TYPES = [
  'insufficient_funds',
  'slot_skipped',
  'blockhash_expired',
  'simulation_error',
  'account_not_found',
  'invalid_instruction',
  'account_in_use',
  'timeout',
  'unknown',
] as const;
export type TxErrorType = typeof TX_ERROR_TYPES[number];

@model({
  description: 'Solana transaction record for Anchor transaction submission, confirmation, retry and error classification',
  settings: {
    forceId: false,
    allowExtendedOperators: true,
    indexes: {
      uniqueTxId: {keys: {txId: 1}, options: {unique: true}},
      uniqueSignature: {keys: {signature: 1}, options: {unique: true}},
      referenceIndex: {keys: {referenceType: 1, referenceId: 1}},
      statusIndex: {keys: {status: 1, attempts: 1}},
    },
  },
})
export class SolanaTx extends TimeStamp {
  @property({
    type: 'string',
    id: true,
    generated: true,
    useDefaultIdType: false,
    postgresql: {dataType: 'uuid'},
  })
  id: string;

  @property({
    type: 'string',
    required: true,
    postgresql: {dataType: 'varchar', dataLength: 128},
    description: 'Deterministic transaction identifier derived from SolanaPdaService',
  })
  txId: string;

  @property({
    type: 'string',
    postgresql: {dataType: 'varchar', dataLength: 256},
    description: 'Solana transaction signature (base58) returned after submission',
  })
  signature?: string;

  @property({
    type: 'string',
    required: true,
    jsonSchema: {enum: [...TX_TYPES]},
    postgresql: {dataType: 'varchar', dataLength: 64},
    description: 'Type of transaction (maps to the on-chain instruction being executed)',
  })
  type: string;

  @property({
    type: 'string',
    required: true,
    postgresql: {dataType: 'varchar', dataLength: 128},
    description: 'Reference type (e.g. campaignId, investmentId, depositId) for traceability',
  })
  referenceType: string;

  @property({
    type: 'string',
    required: true,
    postgresql: {dataType: 'varchar', dataLength: 128},
    description: 'Reference ID linking this transaction to the business entity',
  })
  referenceId: string;

  @property({
    type: 'string',
    required: true,
    default: 'pending',
    jsonSchema: {enum: [...TX_STATES]},
    postgresql: {dataType: 'varchar', dataLength: 32},
    description: 'Current lifecycle state of the transaction',
  })
  status: string;

  @property({
    type: 'number',
    postgresql: {dataType: 'bigint'},
    description: 'Solana slot number where the transaction was confirmed',
  })
  slot?: number;

  @property({
    type: 'string',
    jsonSchema: {enum: [...TX_ERROR_TYPES]},
    postgresql: {dataType: 'varchar', dataLength: 64},
    description: 'Classified error type when the transaction fails',
  })
  errorType?: string;

  @property({
    type: 'string',
    postgresql: {dataType: 'text'},
    description: 'Detailed error message or log from the Solana runtime',
  })
  errorMessage?: string;

  @property({
    type: 'number',
    required: true,
    default: 0,
    postgresql: {dataType: 'integer'},
    description: 'Number of submission/retry attempts so far',
  })
  attempts: number;

  @property({
    type: 'number',
    required: true,
    default: 3,
    postgresql: {dataType: 'integer'},
    description: 'Maximum number of retry attempts allowed before giving up',
  })
  maxAttempts: number;

  @property({
    type: 'object',
    postgresql: {dataType: 'jsonb'},
    description: 'Additional transaction metadata (simulation result, logs, timing)',
  })
  metadata?: object;

  constructor(data?: Partial<SolanaTx>) {
    super(data);
  }
}

export interface SolanaTxRelations {
  // No relations defined yet
}

export type SolanaTxWithRelations = SolanaTx & SolanaTxRelations;
