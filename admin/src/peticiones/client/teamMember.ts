
import { API_ENDPOINTS } from './api-endpoints'
import { crudFactory } from './crud-factory'
// import { HttpClient } from './http'
import { QueryOptions } from 'react-query'
import { HttpClient } from './http'

export const teamMembersClient = {
  ...crudFactory<any, QueryOptions, any>(API_ENDPOINTS.TEAMMEMBERS),
  updateSelected: ({ id, ...input }:  Partial<any> & { id: string }) => {
    
    return HttpClient.put<any>(`${API_ENDPOINTS.TEAMMEMBERS}/selected/${id}`, input)
  }
}
