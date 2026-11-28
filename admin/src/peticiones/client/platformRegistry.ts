import { API_ENDPOINTS } from './api-endpoints'
import { HttpClient } from './http'
import type { PlatformRegistry } from '@/types/solana-types'

export const platformRegistryClient = {
  getCurrent() {
    return HttpClient.get<PlatformRegistry>(API_ENDPOINTS.PLATFORM_REGISTRY)
  },
}
