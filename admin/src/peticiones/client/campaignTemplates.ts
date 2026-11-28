import { API_ENDPOINTS } from './api-endpoints'
import { HttpClient } from './http'
import type { CampaignTemplate } from '@/types/solana-types'

export const campaignTemplatesClient = {
  listLatest() {
    return HttpClient.get<CampaignTemplate[]>(API_ENDPOINTS.CAMPAIGN_TEMPLATES)
  },

  getLatest(templateId: string) {
    return HttpClient.get<CampaignTemplate>(
      `${API_ENDPOINTS.CAMPAIGN_TEMPLATES}/${templateId}`
    )
  },
}
