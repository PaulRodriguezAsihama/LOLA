import { useQuery } from 'react-query'
import { API_ENDPOINTS } from './client/api-endpoints'
import { solanaProjectsClient } from './client/solanaProjects'

export const useSolanaProjectsQuery = () => {
  const { data, error, isLoading } = useQuery(
    [API_ENDPOINTS.SOLANA_PROJECTS],
    () => solanaProjectsClient.findAll(),
    { refetchOnWindowFocus: true }
  )

  return {
    projects: data ?? [],
    error,
    isLoading,
  }
}
