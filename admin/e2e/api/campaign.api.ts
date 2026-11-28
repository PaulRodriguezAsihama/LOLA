/**
 * Campaign API client for E2E tests.
 * Real backend: SolanaCampaignController + SolanaCollateralController
 * Campaign: POST/GET /solana-campaigns, PATCH /solana-campaigns/{id}/state
 * Collateral: POST /solana-collateral/deposit, PATCH /solana-collateral/{id}/confirm
 */

import { withAuth } from './client';
import { CAMPAIGN_TEMPLATE, POLICY_CONFIG } from '../fixtures/test-data';

export interface CreateCampaignInput {
  projectId: string;
  templateId: string;
  name: string;
  description?: string;
  fundingGoal: number;
  minFundingGoal?: number;
  startDate: string;
  endDate: string;
  authority: string;
  platformId: string;
  metadata?: Record<string, any>;
}

export interface DepositCollateralInput {
  campaignId: string;
  depositor: string;
  amount: number;
  collateralMint: string;
}

export interface SolanaCampaignResponse {
  id: string;
  campaignId: string;
  projectId: string;
  templateId: string;
  name: string;
  description?: string;
  fundingGoal: number;
  minFundingGoal?: number;
  startDate: string;
  endDate: string;
  state: string;
  campaignPda: string;
  vaultPda: string;
  authority: string;
  platformId: string;
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface CollateralResponse {
  id: string;
  depositId: string;
  campaignId: string;
  depositor: string;
  amount: number;
  collateralMint: string;
  status: string;
  vaultPda: string;
  txSignature?: string;
  createdAt: string;
}

/**
 * Campaign state enum matching backend SolanaCampaignState.
 * Backend canonical states: draft, collateral_pending, active,
 * partial_success, success, settlement_pending, settled, failed, cancelled.
 */
export enum CampaignState {
  DRAFT = 'draft',
  ACTIVE = 'active',
  SUCCESS = 'success',
  PARTIAL_SUCCESS = 'partial_success',
  FAILED = 'failed',
  SETTLEMENT_PENDING = 'settlement_pending',
  SETTLED = 'settled',
  CANCELLED = 'cancelled',
}

/**
 * Create a new Solana campaign.
 * POST /solana-campaigns
 * Auth: ADM, SUPER
 * Required: projectId, templateId, name, fundingGoal, startDate, endDate, authority, platformId
 */
export async function createCampaign(
  token: string,
  input: CreateCampaignInput
): Promise<SolanaCampaignResponse> {
  const api = withAuth(token);
  if (!input.projectId) throw new Error('projectId is required');
  if (!input.templateId) throw new Error('templateId is required');
  if (!input.name) throw new Error('name is required');
  if (!input.fundingGoal || input.fundingGoal <= 0) throw new Error('fundingGoal must be positive');
  if (!input.authority) throw new Error('authority is required');

  const response = await api.post('/solana-campaigns', input);
  return response.data as SolanaCampaignResponse;
}

/**
 * Get a campaign by its campaignId.
 * GET /solana-campaigns/{campaignId}
 */
export async function getCampaign(
  token: string,
  campaignId: string
): Promise<SolanaCampaignResponse | null> {
  const api = withAuth(token);
  try {
    const response = await api.get(`/solana-campaigns/${campaignId}`);
    return response.data as SolanaCampaignResponse;
  } catch (error: any) {
    if (error.response?.status === 404) return null;
    throw error;
  }
}

/**
 * List all campaigns.
 * GET /solana-campaigns
 */
export async function listCampaigns(
  token: string
): Promise<SolanaCampaignResponse[]> {
  const api = withAuth(token);
  const response = await api.get('/solana-campaigns');
  return response.data as SolanaCampaignResponse[];
}

/**
 * Get campaigns by project ID.
 * GET /solana-campaigns/by-project/{projectId}
 */
export async function getCampaignsByProject(
  token: string,
  projectId: string
): Promise<SolanaCampaignResponse[]> {
  const api = withAuth(token);
  const response = await api.get(`/solana-campaigns/by-project/${projectId}`);
  return response.data as SolanaCampaignResponse[];
}

/**
 * Update campaign state (activate, close, cancel, etc.).
 * PATCH /solana-campaigns/{campaignId}/state
 * Body: { state: 'active' | 'funded' | 'closed' | 'cancelled' }
 * Auth: ADM, SUPER
 */
export async function updateCampaignState(
  token: string,
  campaignId: string,
  state: CampaignState
): Promise<void> {
  const api = withAuth(token);
  await api.patch(`/solana-campaigns/${campaignId}/state`, { state });
}

/**
 * Convenience: Activate campaign (draft → active).
 */
export async function activateCampaign(
  token: string,
  campaignId: string
): Promise<void> {
  return updateCampaignState(token, campaignId, CampaignState.ACTIVE);
}

/**
 * Convenience: Mark campaign as failed (active → failed).
 */
export async function closeCampaign(
  token: string,
  campaignId: string
): Promise<void> {
  return updateCampaignState(token, campaignId, CampaignState.FAILED);
}

/**
 * Convenience: Mark campaign as success (active → success).
 * Used when hard cap is reached.
 */
export async function fundCampaign(
  token: string,
  campaignId: string
): Promise<void> {
  return updateCampaignState(token, campaignId, CampaignState.SUCCESS);
}

/**
 * Convenience: Mark campaign as partial success (active → partial_success).
 * Used when soft cap is reached but hard cap is not.
 */
export async function partialSuccessCampaign(
  token: string,
  campaignId: string
): Promise<void> {
  return updateCampaignState(token, campaignId, CampaignState.PARTIAL_SUCCESS);
}

/**
 * Deposit collateral into a campaign vault.
 * POST /solana-collateral/deposit
 * Auth: ADM, SUPER
 * Required: campaignId, depositor, amount, collateralMint
 */
export async function depositCollateral(
  token: string,
  input: DepositCollateralInput
): Promise<CollateralResponse> {
  const api = withAuth(token);
  const response = await api.post('/solana-collateral/deposit', {
    campaignId: input.campaignId,
    depositor: input.depositor,
    amount: input.amount,
    collateralMint: input.collateralMint,
  });
  return response.data as CollateralResponse;
}

/**
 * Confirm a collateral deposit (after on-chain confirmation).
 * PATCH /solana-collateral/{depositId}/confirm
 * Body: { txSignature }
 * Auth: ADM, SUPER
 */
export async function confirmCollateralDeposit(
  token: string,
  depositId: string,
  txSignature: string
): Promise<CollateralResponse> {
  const api = withAuth(token);
  const response = await api.patch(`/solana-collateral/${depositId}/confirm`, { txSignature });
  return response.data as CollateralResponse;
}

/**
 * Get collateral by campaign.
 * GET /solana-collateral/by-campaign/{campaignId}
 */
export async function getCollateralByCampaign(
  token: string,
  campaignId: string
): Promise<CollateralResponse[]> {
  const api = withAuth(token);
  const response = await api.get(`/solana-collateral/by-campaign/${campaignId}`);
  return response.data as CollateralResponse[];
}

/**
 * Create a campaign with default E2E test configuration.
 */
export async function createDefaultCampaign(
  token: string,
  projectId: string,
  campaignName: string,
  fundingGoal: number,
  minFundingGoal: number,
  authority: string,
  startDate?: Date,
  endDate?: Date
): Promise<SolanaCampaignResponse> {
  const now = new Date();
  return createCampaign(token, {
    projectId,
    templateId: CAMPAIGN_TEMPLATE.templateId,
    name: campaignName,
    description: `E2E test: ${campaignName}`,
    fundingGoal,
    minFundingGoal,
    startDate: (startDate || new Date(now.getTime() - 86400000)).toISOString(),
    endDate: (endDate || new Date(now.getTime() + 7 * 86400000)).toISOString(),
    authority,
    platformId: 'cattle-token-platform-e2e',
    metadata: {
      policyId: POLICY_CONFIG.policyId,
      policyVersion: POLICY_CONFIG.version,
    },
  });
}
