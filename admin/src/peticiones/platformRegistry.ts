import { useQuery } from 'react-query'
import { API_ENDPOINTS } from './client/api-endpoints'
import { platformRegistryClient } from './client/platformRegistry'

export const usePlatformRegistryQuery = () => {
  const { data, error, isLoading } = useQuery(
    [API_ENDPOINTS.PLATFORM_REGISTRY],
    () => platformRegistryClient.getCurrent(),
    {
      retry: false,
      refetchOnWindowFocus: true,
    }
  )

  return {
    registry: data,
    error,
    isLoading,
  }
}
