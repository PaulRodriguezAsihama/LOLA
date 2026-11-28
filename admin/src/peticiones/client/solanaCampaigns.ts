import { API_ENDPOINTS } from './api-endpoints'
import { HttpClient } from './http'
import type { SolanaCampaign, CreateSolanaCampaignInput } from '@/types/solana-types'

export type LaunchPreflightResult = any
export type LaunchExecutionResult = any

export const solanaCampaignsClient = {
  create(data: CreateSolanaCampaignInput) {
    return HttpClient.post<SolanaCampaign>(API_ENDPOINTS.SOLANA_CAMPAIGNS, data)
  },

  findAll() {
    return HttpClient.get<SolanaCampaign[]>(API_ENDPOINTS.SOLANA_CAMPAIGNS)
  },

  getByCampaignId(campaignId: string) {
    return HttpClient.get<SolanaCampaign>(`${API_ENDPOINTS.SOLANA_CAMPAIGNS}/${campaignId}`)
  },

  findByProjectId(projectId: string) {
    return HttpClient.get<SolanaCampaign[]>(
      `${API_ENDPOINTS.SOLANA_CAMPAIGNS}/by-project/${projectId}`
    )
  },

  findTestCampaigns() {
    return HttpClient.get<SolanaCampaign[]>(
      `${API_ENDPOINTS.SOLANA_CAMPAIGNS}/admin/test-data/campaigns`
    )
  },

  updateState(campaignId: string, state: string) {
    return HttpClient.patch<void>(
      `${API_ENDPOINTS.SOLANA_CAMPAIGNS}/${campaignId}/state`,
      { state }
    )
  },

  getLaunchStatus(campaignId: string) {
    return HttpClient.get<LaunchPreflightResult>(
      `${API_ENDPOINTS.SOLANA_CAMPAIGNS}/${campaignId}/launch-status`
    )
  },

  launchCampaign(campaignId: string) {
    return HttpClient.post<LaunchExecutionResult>(
      `${API_ENDPOINTS.SOLANA_CAMPAIGNS}/${campaignId}/launch`,
      {}
    )
  },

  syncCampaign(campaignId: string) {
    return HttpClient.post<{success: boolean; error?: string}>(
      `${API_ENDPOINTS.SOLANA_CAMPAIGNS}/${campaignId}/sync`,
      {}
    )
  },

  deleteTestCampaigns(campaignIds: string[], reason: string) {
    return HttpClient.post<any>(
      `${API_ENDPOINTS.SOLANA_CAMPAIGNS}/admin/test-data/campaigns/delete`,
      { campaignIds, reason }
    )
  },
}
