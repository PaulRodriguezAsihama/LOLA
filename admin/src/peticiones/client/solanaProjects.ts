import { API_ENDPOINTS } from './api-endpoints'
import { HttpClient } from './http'
import type { SolanaProject } from '@/types/solana-types'

export const solanaProjectsClient = {
  findAll() {
    return HttpClient.get<SolanaProject[]>(API_ENDPOINTS.SOLANA_PROJECTS)
  },

  getByProjectId(projectId: string) {
    return HttpClient.get<SolanaProject>(`${API_ENDPOINTS.SOLANA_PROJECTS}/${projectId}`)
  },
}
