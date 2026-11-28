import { Project, ProjectQueryOptions } from '@/types/types'
import { API_ENDPOINTS } from './api-endpoints'
import { crudFactory } from './crud-factory'
// import { HttpClient } from './http'
import { QueryOptions } from 'react-query'
import { HttpClient } from './http'

export const newsClient = {
  ...crudFactory<any, QueryOptions, any>(API_ENDPOINTS.NEWS),

  createNewform(data: any) {
    return HttpClient.postform<any>(`${API_ENDPOINTS.NEWS}`, data)
  },

  patchNewform(id: string, data: any) {
    return HttpClient.patchform<any>(`${API_ENDPOINTS.NEWS}/${id}`, data)
  },
  patchPublish(id: any, data?: any) {
    
    return HttpClient.patch<any>(`${API_ENDPOINTS.NEWS}/${id.id}/publish`, data)
  },
  getNewss: ({
    limit,
    ...params
  }: Partial<ProjectQueryOptions>): any => {
    let eslimit = 100
    if (limit !== undefined) {
      eslimit = limit
    }
    const queryParams = { ...params }

    const filter: any = {
      where: {},
      limit: eslimit
    }
    queryParams.filter = JSON.stringify(filter)
    return HttpClient.get<Project[]>(`${API_ENDPOINTS.PROJECTS}`, queryParams)
  },
  getNews: ({ slug }: Partial<ProjectQueryOptions>): any => {
    const queryParams: any = {
      filter: JSON.stringify({
        include: [
          {
            relation: 'newFileStorages',
            scope: {
              include: [{ relation: 'fileStorage' }]
            }
          }
        ],
        
        where: {
          projectId: slug
        }

      })
    }

    return HttpClient.get<any[]>(`${API_ENDPOINTS.NEWS}`, queryParams)
  },
  getNewsAdmin: ({ slug }: Partial<ProjectQueryOptions>): any => {
    const queryParams: any = {
      filter: JSON.stringify({
        include: [
          {
            relation: 'newFileStorages',
            scope: {
              include: [{ relation: 'fileStorage' }]
            }
          }
        ],
        
        where: {
          projectId: slug
        },
        // where: {},
        limit: 100
      })
    }

    return HttpClient.get<any[]>(`${API_ENDPOINTS.NEWSADMIN}`, queryParams)
  },
  getNew: ({ slug }: Partial<ProjectQueryOptions>): any => {
    const queryParams: any = {
      filter: JSON.stringify({
        include: [
          {
            relation: 'newFileStorages',
            scope: {
              include: [{ relation: 'fileStorage' }]
            }
          }
        ]
      })
    }

    return HttpClient.get<any[]>(`${API_ENDPOINTS.NEWS}/${slug}`, queryParams)
  },
  getNewAdmin: ({ slug }: Partial<ProjectQueryOptions>): any => {
    const queryParams: any = {
      filter: JSON.stringify({
        include: [
          {
            relation: 'newFileStorages',
            scope: {
              include: [{ relation: 'fileStorage' }]
            }
          }
        ]
      })
    }

    return HttpClient.get<any[]>(`${API_ENDPOINTS.NEWSADMIN}/${slug}`, queryParams)
  },
  getProject1: ({ slug }: Partial<ProjectQueryOptions>): any => {
    const queryParams: any = {
      filter: JSON.stringify({
        include: [
          {
            relation: 'company',
            scope: {
              include: [{ relation: 'user' }]
            }
          },

          {
            relation: 'campaigns',
            scope: {
              include: [
                {
                  relation: 'milestones'
                },
                {
                  relation: 'payments'
                },
                {
                  relation: 'periodicPayments'
                }
              ]
            }
          },
          {
            relation: 'news'
          }
        ]
        // where: {},
        // limit: eslimit
      })
    }

    return HttpClient.get<any[]>(`${API_ENDPOINTS.PROJECTS}/${slug}`, queryParams)
  }
}
