export type SolanaCampaignState =
  | 'draft'
  | 'collateral_pending'
  | 'active'
  | 'partial_success'
  | 'success'
  | 'settlement_pending'
  | 'settled'
  | 'failed'
  | 'cancelled';

export interface SolanaCampaign {
  id: string
  campaignId: string
  projectId: string
  templateId: string
  name: string
  description?: string
  fundingGoal: number
  minFundingGoal?: number
  startDate: string
  endDate: string
  state: SolanaCampaignState
  campaignPda: string
  vaultPda: string
  authority: string
  platformId: string
  metadata?: Record<string, any>
  createdAt: string
  updatedAt: string
  isTest: boolean
}

export interface CreateSolanaCampaignInput {
  projectId: string
  templateId: string
  name: string
  description?: string
  fundingGoal: number
  minFundingGoal?: number
  startDate: string
  endDate: string
  authority: string
  platformId: string
  metadata?: Record<string, any>
  /** On-chain: collateral amount in smallest token units */
  collateralAmount?: number
  /** On-chain: token price in smallest units */
  tokenPrice?: number
  /** On-chain: collateral token mint address (e.g. USDT) */
  collateralMint?: string
}

export interface SolanaProject {
  id: string
  projectId: string
  name: string
  symbol: string
  supply: number
  decimals: number
  projectPda: string
  mintPda: string
  metadataPda: string
  authority: string
  status: string
  platformId: string
  metadata?: Record<string, any>
  createdAt: string
  updatedAt: string
}

export interface CampaignTemplate {
  id: string
  templateId: string
  version: number
  name: string
  description?: string
  campaignType: 'equity' | 'debt' | 'donation' | 'reward' | 'retirement'
  configuration: Record<string, any>
  policyBindings?: Record<string, any>
  metadata?: Record<string, any>
  status: 'active' | 'deprecated'
  createdAt: string
  updatedAt: string
}

export interface PlatformRegistry {
  id: string
  platformId: string
  governanceAuthority: string
  operationsAuthority: string
  treasuryAuthority: string
  defaultTokenProgram?: string
  defaultCollateralMint?: string
  defaultSoftCapBps?: number
  defaultHardCapBps?: number
  defaultInvestmentMode?: 'public' | 'whitelist'
  defaultFailPolicy?: string
  platformState: 'active' | 'paused' | 'maintenance'
  policyVersion?: number
  createdAt: string
  updatedAt: string
}

export type SolanaInvestmentStatus = 'pending' | 'confirmed' | 'claimed' | 'refunded'

export interface SolanaInvestment {
  id: string
  investmentId: string
  campaignId: string
  investor: string
  amount: number
  tokenMint: string
  positionPda: string
  status: SolanaInvestmentStatus
  txSignature?: string
  returns?: number
  metadata?: Record<string, any>
  createdAt: string
  updatedAt: string
}

export interface CreateSolanaInvestmentInput {
  campaignId: string
  investor: string
  amount: number
  tokenMint: string
  /** On-chain transaction signature — when provided, the backend skips on-chain execution */
  txSignature?: string
  metadata?: Record<string, any>
}
