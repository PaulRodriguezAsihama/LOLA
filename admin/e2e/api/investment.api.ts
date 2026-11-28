/**
 * Investment API client for E2E tests.
 * Real backend: SolanaInvestmentController
 * Endpoints:
 *   POST /solana-investments/invest
 *   GET /solana-investments/{id}
 *   GET /solana-investments/by-campaign/{campaignId}
 *   GET /solana-investments/by-investor/{investor}
 *   PATCH /solana-investments/{id}/confirm
 *   PATCH /solana-investments/{id}/claim
 *   PATCH /solana-investments/{id}/refund
 *   POST /solana-investments/by-campaign/{campaignId}/calculate-returns
 */

import { withAuth } from './client';

export interface InvestInput {
  campaignId: string;
  investor: string;
  amount: number;
  tokenMint: string;
  metadata?: Record<string, any>;
}

export interface SolanaInvestmentResponse {
  id: string;
  investmentId: string;
  campaignId: string;
  investor: string;
  amount: number;
  tokenMint: string;
  returns?: number;
  positionPda: string;
  status: string;
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

/**
 * Invest in an active campaign.
 * POST /solana-investments/invest
 * Auth: ADM, SUPER, USER
 * Required: campaignId, investor, amount, tokenMint
 */
export async function invest(
  token: string,
  input: InvestInput
): Promise<SolanaInvestmentResponse> {
  const api = withAuth(token);
  const response = await api.post('/solana-investments/invest', {
    campaignId: input.campaignId,
    investor: input.investor,
    amount: input.amount,
    tokenMint: input.tokenMint,
    metadata: input.metadata,
  });
  return response.data as SolanaInvestmentResponse;
}

/**
 * Get an investment by its investmentId.
 * GET /solana-investments/{investmentId}
 */
export async function getInvestment(
  token: string,
  investmentId: string
): Promise<SolanaInvestmentResponse | null> {
  const api = withAuth(token);
  try {
    const response = await api.get(`/solana-investments/${investmentId}`);
    return response.data as SolanaInvestmentResponse;
  } catch (error: any) {
    if (error.response?.status === 404) return null;
    throw error;
  }
}

/**
 * List investments by campaign.
 * GET /solana-investments/by-campaign/{campaignId}
 */
export async function getInvestmentsByCampaign(
  token: string,
  campaignId: string
): Promise<SolanaInvestmentResponse[]> {
  const api = withAuth(token);
  const response = await api.get(`/solana-investments/by-campaign/${campaignId}`);
  return response.data as SolanaInvestmentResponse[];
}

/**
 * List investments by investor wallet.
 * GET /solana-investments/by-investor/{investor}
 */
export async function getInvestmentsByInvestor(
  token: string,
  investor: string
): Promise<SolanaInvestmentResponse[]> {
  const api = withAuth(token);
  const response = await api.get(`/solana-investments/by-investor/${investor}`);
  return response.data as SolanaInvestmentResponse[];
}

/**
 * Get total confirmed investment for a campaign.
 * GET /solana-investments/by-campaign/{campaignId}/total
 */
export async function getTotalInvested(
  token: string,
  campaignId: string
): Promise<{ campaignId: string; totalInvested: number }> {
  const api = withAuth(token);
  const response = await api.get(`/solana-investments/by-campaign/${campaignId}/total`);
  return response.data as { campaignId: string; totalInvested: number };
}

/**
 * Confirm a pending investment (after on-chain confirmation).
 * PATCH /solana-investments/{investmentId}/confirm
 * Body: { txSignature }
 * Auth: ADM, SUPER
 */
export async function confirmInvestment(
  token: string,
  investmentId: string,
  txSignature: string
): Promise<SolanaInvestmentResponse> {
  const api = withAuth(token);
  const response = await api.patch(`/solana-investments/${investmentId}/confirm`, { txSignature });
  return response.data as SolanaInvestmentResponse;
}

/**
 * Calculate returns for all confirmed investments in a campaign.
 * POST /solana-investments/by-campaign/{campaignId}/calculate-returns
 * Optional body: { returnRateBps }
 * Auth: ADM, SUPER
 */
export async function calculateReturns(
  token: string,
  campaignId: string,
  returnRateBps?: number
): Promise<{ campaignId: string; updatedCount: number }> {
  const api = withAuth(token);
  const body = returnRateBps !== undefined ? { returnRateBps } : undefined;
  const response = await api.post(
    `/solana-investments/by-campaign/${campaignId}/calculate-returns`,
    body
  );
  return response.data as { campaignId: string; updatedCount: number };
}

/**
 * Claim return on an investment.
 * PATCH /solana-investments/{investmentId}/claim
 * Optional body: { txSignature }
 */
export async function claimReturn(
  token: string,
  investmentId: string,
  txSignature?: string
): Promise<SolanaInvestmentResponse> {
  const api = withAuth(token);
  const body = txSignature ? { txSignature } : undefined;
  const response = await api.patch(`/solana-investments/${investmentId}/claim`, body);
  return response.data as SolanaInvestmentResponse;
}

/**
 * Refund an investment (when campaign fails or is cancelled).
 * PATCH /solana-investments/{investmentId}/refund
 * Auth: ADM, SUPER
 */
export async function refundInvestment(
  token: string,
  investmentId: string
): Promise<SolanaInvestmentResponse> {
  const api = withAuth(token);
  const response = await api.patch(`/solana-investments/${investmentId}/refund`);
  return response.data as SolanaInvestmentResponse;
}
