import {model, property} from '@loopback/repository';
import {TimeStamp} from './time-stamp.model';

export const INVESTMENT_STATES = ['pending', 'confirmed', 'claimed', 'refunded'] as const;
export type InvestmentState = typeof INVESTMENT_STATES[number];

@model({
  description: 'Investment record for an active Solana campaign, tracking investor position and returns',
  settings: {
    forceId: false,
    allowExtendedOperators: true,
    indexes: {
      uniqueInvestmentId: {keys: {investmentId: 1}, options: {unique: true}},
      campaignInvestments: {keys: {campaignId: 1, status: 1}},
      investorPositions: {keys: {investor: 1, status: 1}},
      // One on-chain transaction backs at most one investment (NULLs allowed).
      uniqueInvestmentTxSignature: {keys: {txSignature: 1}, options: {unique: true}},
    },
    // Declared here (not only in SQL) so LoopBack's autoupdate keeps it: it drops
    // FKs and indexes that the models do not declare.
    foreignKeys: {
      campaign: {
        name: 'solanainvestment_campaignid_fkey',
        entity: 'SolanaCampaign',
        entityKey: 'campaignid',
        foreignKey: 'campaignid',
      },
    },
  },
})
export class SolanaInvestment extends TimeStamp {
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
    description: 'Deterministic investment identifier derived from SolanaPdaService',
  })
  investmentId: string;

  @property({
    type: 'string',
    required: true,
    postgresql: {dataType: 'varchar', dataLength: 128},
    description: 'Reference to the Solana campaign (campaignId) where the investment is made',
  })
  campaignId: string;

  @property({
    type: 'string',
    required: true,
    postgresql: {dataType: 'varchar', dataLength: 128},
    description: 'Investor wallet address that made the investment',
  })
  investor: string;

  @property({
    type: 'number',
    required: true,
    postgresql: {dataType: 'bigint'},
    description: 'Investment amount in smallest token units',
  })
  amount: number;

  @property({
    type: 'string',
    required: true,
    postgresql: {dataType: 'varchar', dataLength: 128},
    description: 'Mint address of the token used for investment (e.g. USDT)',
  })
  tokenMint: string;

  @property({
    type: 'string',
    required: true,
    postgresql: {dataType: 'varchar', dataLength: 128},
    description: 'Solana PDA address of the investor position account',
  })
  positionPda: string;

  @property({
    type: 'string',
    required: true,
    default: 'pending',
    jsonSchema: {enum: [...INVESTMENT_STATES]},
    postgresql: {dataType: 'varchar', dataLength: 32},
    description: 'Current state of the investment',
  })
  status: string;

  @property({
    type: 'string',
    postgresql: {dataType: 'varchar', dataLength: 256},
    description: 'Solana transaction signature when the investment is submitted on-chain',
  })
  txSignature?: string;

  @property({
    type: 'number',
    postgresql: {dataType: 'bigint'},
    description: 'Calculated return amount in smallest token units (set when campaign settles)',
  })
  returns?: number;

  @property({
    type: 'object',
    postgresql: {dataType: 'jsonb'},
    description: 'Additional investment metadata (reference, notes, documents)',
  })
  metadata?: object;

  constructor(data?: Partial<SolanaInvestment>) {
    super(data);
  }
}

export interface SolanaInvestmentRelations {
  // No relations defined yet
}

export type SolanaInvestmentWithRelations = SolanaInvestment & SolanaInvestmentRelations;
