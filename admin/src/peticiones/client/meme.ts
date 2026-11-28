import { API_ENDPOINTS } from './api-endpoints'
import { HttpClient } from './http'
import type { SolanaProject } from '@/types/solana-types'
import type { SolanaCampaign } from '@/types/solana-types'

export type MemeProjectMetadata = {
  kind: 'meme'
  slug: string
  tagline?: string
  mascotImage?: string
  theme?: Record<string, unknown>
  socials?: Record<string, unknown>
  herd?: { count: number; avgPriceUsd: number }
}

export type BuildMintTxInput = {
  /** base58 mint public key generated client-side by the admin wallet */
  mintAddress: string
  /** wallet that signs, pays fees and holds the supply */
  authority: string
  decimals: number
  /** supply in smallest units as an integer string to avoid precision loss */
  supplyRaw: string
}

export type BuildMintTxResult = {
  txData: string
  mint: string
  authority: string
  decimals: number
  supplyRaw: string
}

export type ConfirmMintInput = {
  mint: string
  txSignature: string
  mintAuthority?: string
}

export type CreateMemeProjectInput = {
  name: string
  symbol: string
  supply: number
  decimals: number
  authority: string
  platformId: string
  tokenPrice: number
  collateralMint?: string
  metadata: MemeProjectMetadata
}

export type MemeTokenSummary = {
  slug: string
  symbol: string
  name: string
  mint: string
  projectId: string
  projectPda: string
  campaignId: string | null
  campaignPda: string | null
  vaultPda: string | null
  state: string | null
  startDate: string | null
  endDate: string | null
  durationDays: number | null
  supply: number
  decimals: number
  fundingGoal: number | null
  minFundingGoal: number | null
  totalRaised: number
  totalCollateral: number
  holders: number
  investmentsCount: number
  progressPct: number
  impliedPrice: number | null
  displayPrice: string | null
  authority: string
  platformId: string
  tagline: string | null
  mascotImage: string | null
  theme: Record<string, unknown> | null
  socials: Record<string, unknown> | null
  herd: Record<string, unknown> | null
  collateralMint: string | null
  cluster: string
}

export const memeClient = {
  createProject(data: CreateMemeProjectInput) {
    return HttpClient.post<SolanaProject>(API_ENDPOINTS.SOLANA_PROJECTS, data)
  },

  getBySymbol(symbol: string) {
    return HttpClient.get<MemeTokenSummary>(
      `${API_ENDPOINTS.PUBLIC_MEME_TOKENS}/${symbol.toUpperCase()}`
    )
  },

  list() {
    return HttpClient.get<MemeTokenSummary[]>(API_ENDPOINTS.PUBLIC_MEME_TOKENS)
  },

  buildMintTx(projectId: string, data: BuildMintTxInput) {
    return HttpClient.post<BuildMintTxResult>(
      `${API_ENDPOINTS.SOLANA_PROJECTS}/${projectId}/build-mint-tx`,
      data
    )
  },

  confirmMint(projectId: string, data: ConfirmMintInput) {
    return HttpClient.post<SolanaProject>(
      `${API_ENDPOINTS.SOLANA_PROJECTS}/${projectId}/confirm-mint`,
      data
    )
  },
}

export type { SolanaCampaign }
