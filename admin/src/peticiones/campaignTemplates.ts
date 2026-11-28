import { useQuery } from 'react-query'
import { API_ENDPOINTS } from './client/api-endpoints'
import { campaignTemplatesClient } from './client/campaignTemplates'

export const useCampaignTemplatesQuery = () => {
  const { data, error, isLoading } = useQuery(
    [API_ENDPOINTS.CAMPAIGN_TEMPLATES],
    () => campaignTemplatesClient.listLatest(),
    { refetchOnWindowFocus: true }
  )

  return {
    templates: data ?? [],
    error,
    isLoading,
  }
}
