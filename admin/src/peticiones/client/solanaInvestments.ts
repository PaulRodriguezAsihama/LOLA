import { API_ENDPOINTS } from './api-endpoints'
import { HttpClient } from './http'
import type { SolanaInvestment, CreateSolanaInvestmentInput } from '@/types/solana-types'

export type BuildInvestTxInput = {
  campaignId: string
  investor: string
  amount: number
  tokenMint: string
}

export type BuildInvestTxResponse = {
  txData: string
}

export type ConfirmInvestmentBody = {
  txSignature: string
  metadata?: Record<string, any>
}

export type CalculateReturnsBody = {
  returnRateBps?: number
}

export type ClaimReturnBody = {
  txSignature?: string
  metadata?: Record<string, any>
}

export const solanaInvestmentsClient = {
  buildTx(data: BuildInvestTxInput) {
    return HttpClient.post<BuildInvestTxResponse>(
      `${API_ENDPOINTS.SOLANA_INVESTMENTS}/build-tx`,
      data
    )
  },

  invest(data: CreateSolanaInvestmentInput) {
    return HttpClient.post<SolanaInvestment>(
      `${API_ENDPOINTS.SOLANA_INVESTMENTS}/invest`,
      data
    )
  },

  findAll() {
    return HttpClient.get<SolanaInvestment[]>(API_ENDPOINTS.SOLANA_INVESTMENTS)
  },

  getByInvestmentId(investmentId: string) {
    return HttpClient.get<SolanaInvestment>(
      `${API_ENDPOINTS.SOLANA_INVESTMENTS}/${investmentId}`
    )
  },

  getByCampaignId(campaignId: string) {
    return HttpClient.get<SolanaInvestment[]>(
      `${API_ENDPOINTS.SOLANA_INVESTMENTS}/by-campaign/${campaignId}`
    )
  },

  getByInvestor(investor: string) {
    return HttpClient.get<SolanaInvestment[]>(
      `${API_ENDPOINTS.SOLANA_INVESTMENTS}/by-investor/${investor}`
    )
  },

  getTotalInvested(campaignId: string) {
    return HttpClient.get<{ campaignId: string; totalInvested: number }>(
      `${API_ENDPOINTS.SOLANA_INVESTMENTS}/by-campaign/${campaignId}/total`
    )
  },

  confirmInvestment(investmentId: string, data: ConfirmInvestmentBody) {
    return HttpClient.patch<SolanaInvestment>(
      `${API_ENDPOINTS.SOLANA_INVESTMENTS}/${investmentId}/confirm`,
      data
    )
  },

  calculateReturns(campaignId: string, data?: CalculateReturnsBody) {
    return HttpClient.post<{ campaignId: string; updatedCount: number }>(
      `${API_ENDPOINTS.SOLANA_INVESTMENTS}/by-campaign/${campaignId}/calculate-returns`,
      data ?? {}
    )
  },

  claimReturn(investmentId: string, data?: ClaimReturnBody) {
    return HttpClient.patch<SolanaInvestment>(
      `${API_ENDPOINTS.SOLANA_INVESTMENTS}/${investmentId}/claim`,
      data ?? {}
    )
  },

  refundInvestment(investmentId: string) {
    return HttpClient.patch<SolanaInvestment>(
      `${API_ENDPOINTS.SOLANA_INVESTMENTS}/${investmentId}/refund`,
      {}
    )
  },
}
