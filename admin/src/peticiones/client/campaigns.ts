import { Project, ProjectQueryOptions } from '@/types/types'
import { API_ENDPOINTS } from './api-endpoints'
import { crudFactory } from './crud-factory'
// import { HttpClient } from './http'
import { QueryOptions } from 'react-query'
import { HttpClient } from './http'
export const campaignsClient = {
  ...crudFactory<any, QueryOptions, any>(API_ENDPOINTS.CAMPAIGNS),
  // deleteimagecompany({ id, type }: Partial<InputType> & { id: string | undefined; type: string | undefined }) {
  //   return HttpClient.delete<any>(`${API_ENDPOINTS.PROJECTS}/${id}/${type}`)
  // },
  // deleteDocumentProject({ id, type, iddoc }: Partial<InputType> & { id: string | undefined; type: string | undefined;iddoc: string | undefined  }) {
  //   return HttpClient.delete<any>(`${API_ENDPOINTS.PROJECTS}/${id}/${type}/${iddoc}`)
  // },
  campaignMilestone({ id, data }: any & { id: string | undefined }) {
    return HttpClient.post<any>(`${API_ENDPOINTS.CAMPAIGNS}/${id}/milestone`, data)
  },
  campaignPayment({ id, data }: any & { id: string | undefined }) {
    return HttpClient.post<any>(`${API_ENDPOINTS.CAMPAIGNS}/${id}/payment`, data)
  },
  campaignPeriodicPayment({ id, ...data }: any & { id: string | undefined }) {
    return HttpClient.patch<any>(`${API_ENDPOINTS.CAMPAIGNS}/${id}/periodic-payment`, data)
  },
  campaignMilestonePatch({ id, data }: any & { id: string | undefined }) {
    return HttpClient.patch<any>(`${API_ENDPOINTS.MILESTONES}/${id}`, data)
  },
  getstats({ slug, startDate, endDate }: { slug: string; startDate?: string; endDate?: string }) {
    let url = `${API_ENDPOINTS.CAMPAIGNS}/stats/${slug}`
  
    const params = new URLSearchParams()
  
    if (startDate) {
      params.append('startDate', startDate)
    }
    if (endDate) {
      params.append('endDate', endDate)
    }
  
    // Si hay alguno, agregamos ?param=valor
    const queryString = params.toString()
    if (queryString) {
      url += `?${queryString}`
    }
  
    return HttpClient.get<any>(url)
  },
  deleteCampaign({ id,newId }: { id: any, newId: any }) {
    return HttpClient.patch<boolean>(`${API_ENDPOINTS.CAMPAIGNS}/cancel/${id}?newId=${newId}`, {});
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
      // include: [
      // {
      //   relation: 'identityRequests',
      //   scope: {
      //     include: [
      //       {
      //         relation: 'identityFiles'
      //       }
      //     ]
      //   }
      // },
      // {
      //   relation: 'country'
      // }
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
      // ],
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
  getInvestor: ({ slug }: Partial<ProjectQueryOptions>): any => {
    const queryParams: any = {
      filter: JSON.stringify({
       
        // where: {},
        limit: 420
      })
    }
    
    return HttpClient.get<any[]>(`${API_ENDPOINTS.CAMPAIGNS}/investors/${slug}`, queryParams)
  }
  // getCompany: ({
  //   // type, name, category, promoted, self, page,
  //   limit,
  //   //  ...params

  //  }: Partial<ProjectQueryOptions>): any => {
  //   let eslimit = 10
  //   if (limit !== undefined) {
  //     eslimit = limit
  //   }

  //   const queryParams: any = {
  //     filter: JSON.stringify({
  //       include: [
  //         // {
  //         //   relation: 'identityRequests',
  //         //   scope: {
  //         //     include: [
  //         //       {
  //         //         relation: 'identityFiles'
  //         //       }
  //         //     ]
  //         //   }
  //         // },
  //         // {
  //         //   relation: 'country'
  //         // }
  //         // {
  //         //   relation: 'manager',
  //         //   scope: {
  //         //     include: [
  //         //       {
  //         //         relation: 'addresses'
  //         //       }
  //         //     ]
  //         //   }
  //         // }
  //       ],
  //       where: {},
  //       limit: eslimit
  //     })
  //   }

  //   return HttpClient.get<any[]>(`${API_ENDPOINTS.PROJECTS}`, queryParams)
  // }
}
