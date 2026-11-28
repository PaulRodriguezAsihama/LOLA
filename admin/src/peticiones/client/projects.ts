import { Project, ProjectQueryOptions } from '@/types/types'
import { API_ENDPOINTS } from './api-endpoints'
import { crudFactory } from './crud-factory'
// import { HttpClient } from './http'
import { QueryOptions } from 'react-query'
import { HttpClient } from './http'
import { InputType } from 'zlib'

export const projectClient = {
  ...crudFactory<any, QueryOptions, any>(API_ENDPOINTS.PROJECTS),
  deleteimagecompany({ id, type }: Partial<InputType> & { id: string | undefined; type: string | undefined }) {
    return HttpClient.delete<any>(`${API_ENDPOINTS.PROJECTS}/${id}/${type}`)
  },
  deleteDocumentProject({
    id,
    type,
    iddoc
  }: Partial<InputType> & { id: string | undefined; type: string | undefined; iddoc: string | undefined }) {
    return HttpClient.delete<any>(`${API_ENDPOINTS.PROJECTS}/${id}/${type}/${iddoc}`)
  },
  deleteAudit({ id }: Partial<InputType> & { id: string | undefined }) {
    return HttpClient.delete<any>(`${API_ENDPOINTS.AUDITS}/${id}`)
  },
  deletePayments({ id }: Partial<InputType> & { id: string | undefined }) {
    return HttpClient.delete<any>(`${API_ENDPOINTS.PAYMENTS}/${id}`)
  },
  deleteMilestones({ id }: Partial<InputType> & { id: string | undefined }) {
    return HttpClient.delete<any>(`${API_ENDPOINTS.MILESTONES}/${id}`)
  },
  patchToken({ id, ...input }: Partial<any> & { id: string }) {
    return HttpClient.patch<TypeError>(`tokens/${id}`, input)
  },
  patchpublish({ id, ...input }: Partial<string | undefined | any> & { id: string | undefined }) {
    return HttpClient.patch<TypeError>(`${API_ENDPOINTS.PROJECTS}/${id}/publish`, input)
  },
  // paginated: ({
  //   type,
  //   name,
  //   category,
  //   promoted,
  //   self,
  //   ...params
  // }: Partial<ProductQueryOptions>) => {
  //   const filter = HttpClient.formatFilterParams({ name, category, promoted });
  //   const queryParams = { ...params };

  //   if (filter) {
  //     queryParams.filter = filter;
  //   }

  //   queryParams.filter = JSON.stringify({
  //     ...JSON.parse(queryParams.filter || '{}'),
  //     include: [
  //       { relation: 'brand' },
  //       { relation: 'priceLevels' },
  //       { relation: 'subCategory' },
  //       {
  //         relation: 'productFiles',
  //         scope: {
  //           include: [{ relation: 'fileStorage' }],
  //         },
  //       },
  //     ],
  //   });

  //   return HttpTicona.get<ProductosPaginator>(
  //     API_ENDPOINTS_TICONA.PRODUCTS,
  //     queryParams,
  //   );
  // },
  getProjects: ({
    // type, name, category, promoted, self, page,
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
  getProject: ({ slug }: Partial<ProjectQueryOptions>): any => {
    const queryParams: any = {
      filter: JSON.stringify({
        include: [
          {
            relation: 'company',
            scope: {
              include: [
                {
                  relation: 'companyFileStorages',
                  scope: {
                    include: [
                      {
                        relation: 'fileStorage'
                      }
                    ]
                  }
                },
                {
                  relation: 'teamMembers',
                  scope: {
                    include: [
                      {
                        relation: 'user',
                        scope: {
                          include: [
                            {
                              relation: 'profile'
                            },
                            {
                              relation: 'channels'
                            }
                          ]
                        }
                      }
                    ]
                  }
                },
                {
                  relation: 'channels'
                },
                {
                  relation: 'locations'
                }
              ]
            }
          },
          {
            relation: 'projectFileStorages',
            scope: {
              include: [
                {
                  relation: 'fileStorage'
                }
              ]
            }
          },
          {
            relation: 'locations'
          },
          {
            relation: 'audits',
            scope: {
              include: [
                {
                  relation: 'image'
                }
              ]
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
            relation: 'tokens'
          }
          // {
          //   relation: 'manager',
          //   scope: {
          //     include: [
          //       {
          //         relation: 'addresses'
          //       }
          //     ]
          //   }
          // }
        ]
        // where: {},
        // limit: eslimit
      })
    }

    return HttpClient.get<any[]>(`${API_ENDPOINTS.PROJECTS}/${slug}`, queryParams)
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
  },
  getArchivedProjects: ({
    limit,
    ...params
  }: Partial<ProjectQueryOptions>): any => {
    const queryParams: { [key: string]: any } = { ...params }
    const filter: any = {
      where: {},
      limit: limit ?? 100
    }
    queryParams.filter = JSON.stringify(filter)
    return HttpClient.get<any[]>(`${API_ENDPOINTS.PROJECTS_ADMIN}/archived`, queryParams)
  },
  softDeleteProject: ({ id, reason }: { id: string; reason: string }) => {
    return HttpClient.post<any>(`${API_ENDPOINTS.PROJECTS_ADMIN}/${id}/soft-delete`, { reason })
  },
  restoreProject: ({ id, reason }: { id: string; reason?: string }) => {
    return HttpClient.post<any>(`${API_ENDPOINTS.PROJECTS_ADMIN}/${id}/restore`, { reason })
  },
  hardDeleteProject: ({ id, reason }: { id: string; reason: string }) => {
    return HttpClient.delete<any>(`${API_ENDPOINTS.PROJECTS_ADMIN}/${id}/permanent`, { data: { reason } })
  }
}
