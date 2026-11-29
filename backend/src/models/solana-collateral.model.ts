import {model, property} from '@loopback/repository';
import {TimeStamp} from './time-stamp.model';

export const COLLATERAL_STATES = ['pending', 'confirmed', 'released', 'disputed'] as const;
export type CollateralState = typeof COLLATERAL_STATES[number];

@model({
  description: 'Collateral deposit record for a Solana campaign vault ensuring execution is guaranteed by policy',
  settings: {
    forceId: false,
    allowExtendedOperators: true,
    indexes: {
      uniqueDepositId: {keys: {depositId: 1}, options: {unique: true}},
      campaignDeposits: {keys: {campaignId: 1, status: 1}},
      // One on-chain transaction backs at most one deposit (NULLs allowed).
      uniqueCollateralTxSignature: {keys: {txSignature: 1}, options: {unique: true}},
    },
    // Declared here (not only in SQL) so LoopBack's autoupdate keeps it: it drops
    // FKs and indexes that the models do not declare.
    foreignKeys: {
      campaign: {
        name: 'solanacollateral_campaignid_fkey',
        entity: 'SolanaCampaign',
        entityKey: 'campaignid',
        foreignKey: 'campaignid',
      },
    },
  },
})
export class SolanaCollateral extends TimeStamp {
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
    description: 'Deterministic deposit identifier derived from SolanaPdaService',
  })
  depositId: string;

  @property({
    type: 'string',
    required: true,
    postgresql: {dataType: 'varchar', dataLength: 128},
    description: 'Reference to the Solana campaign (campaignId) where collateral is deposited',
  })
  campaignId: string;

  @property({
    type: 'string',
    required: true,
    postgresql: {dataType: 'varchar', dataLength: 128},
    description: 'Treasury wallet address that deposited the collateral',
  })
  depositor: string;

  @property({
    type: 'number',
    required: true,
    postgresql: {dataType: 'bigint'},
    description: 'Collateral amount in smallest token units',
  })
  amount: number;

  @property({
    type: 'string',
    required: true,
    postgresql: {dataType: 'varchar', dataLength: 128},
    description: 'Mint address of the collateral token (e.g. USDT)',
  })
  collateralMint: string;

  @property({
    type: 'string',
    required: true,
    default: 'pending',
    jsonSchema: {enum: [...COLLATERAL_STATES]},
    postgresql: {dataType: 'varchar', dataLength: 32},
    description: 'Current state of the collateral deposit',
  })
  status: string;

  @property({
    type: 'string',
    postgresql: {dataType: 'varchar', dataLength: 256},
    description: 'Solana transaction signature when the deposit is submitted on-chain',
  })
  txSignature?: string;

  @property({
    type: 'object',
    postgresql: {dataType: 'jsonb'},
    description: 'Additional deposit metadata (reference, notes, documents)',
  })
  metadata?: object;

  constructor(data?: Partial<SolanaCollateral>) {
    super(data);
  }
}

export interface SolanaCollateralRelations {
  // No relations defined yet
}

export type SolanaCollateralWithRelations = SolanaCollateral & SolanaCollateralRelations;
