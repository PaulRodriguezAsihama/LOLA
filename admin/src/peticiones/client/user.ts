import { AuthResponse, ChangePasswordInput, ForgetPasswordInput, LoginInput, Manager, SignUpInput, UserQueryOptions } from '@/types/types'
//import { API_ENDPOINTS } from './api-endpoints';
import { API_ENDPOINTS } from './api-endpoints'
import { HttpClient } from './http'

export const userClient = {
  signup: (variables: SignUpInput) => {
    return HttpClient.post<any>(API_ENDPOINTS.SIGNUP, variables)
  },
  login: (variables: LoginInput) => {
    return HttpClient.post<AuthResponse>(API_ENDPOINTS.LOGIN, variables)
  },

  logout: () => {
    return HttpClient.post<any>(API_ENDPOINTS.LOGOUT, {})
  },
  whoami: () => {
    return HttpClient.get<any>(API_ENDPOINTS.WHOAMI)
  },
  getUser: ({ id }: { id: string }) => {
    return HttpClient.get<Manager>(`${API_ENDPOINTS.USERS}/${id}`)
  },
  update: ({ id, input }: { id: string; input: any }) => {
    return HttpClient.patch<Manager>(`${API_ENDPOINTS.USERS}/${id}`, input)
  },
  verify: ({ id, input }: { id: string; input: any }) => {
    return HttpClient.patch<Manager>(`${API_ENDPOINTS.USERS}/verify/${id}`, input)
  },
  verifyrole: ({ id, input }: { id: string; input: any }) => {
    return HttpClient.patch<Manager>(`${API_ENDPOINTS.USERS}/role/${id}`, input)
  },
  forgetPassword: (variables: ForgetPasswordInput) => {
    return HttpClient.post<any>(API_ENDPOINTS.PRERESET, variables);
  },
  changePassword: (variables: ChangePasswordInput) => {
    return HttpClient.post<any>(API_ENDPOINTS.CHANGE_PASSWORD, variables);
  },
  getUsers: ({ 
    // type, name, category, promoted, self, page, 
    limit,
    //  ...params
    
   }: Partial<UserQueryOptions>): any => {
    let eslimit = 300
    if (limit !== undefined) {
      eslimit = limit
    }

    const queryParams: any = {
      filter: JSON.stringify({
        include: [
          {
            relation: 'identityRequests',
            scope: {
              include: [
                {
                  relation: 'identityFiles',
                  scope:{
                    include:[
                      {
                        relation: 'fileStorage'
                      }
                    ]
                  }
                }
              ]
            }
          },
          {
            relation: 'country'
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
        ],
        where: {},
        limit: eslimit
      })
    }

    return HttpClient.get<Manager[]>(`${API_ENDPOINTS.USERS}`, queryParams)
  },
  getUsersSimple: ({ 
    // type, name, category, promoted, self, page, 
    limit,
    //  ...params
    
   }: Partial<UserQueryOptions>): any => {
    let eslimit = 300
    if (limit !== undefined) {
      eslimit = limit
    }

    const queryParams: any = {
      filter: JSON.stringify({
        include: [
          {
            relation:'identityRequests'
            
          },
          
        //   // {
        //   //   relation: 'manager',
        //   //   scope: {
        //   //     include: [
        //   //       {
        //   //         relation: 'addresses'
        //   //       }
        //   //     ]
        //   //   }
        //   // }
        ],
        where: {},
        limit: eslimit
      })
    }

    return HttpClient.get<Manager[]>(`${API_ENDPOINTS.USERS}`, queryParams)
  },
  getUser1: ({ id }: { id: string })  => {

    const queryParams: any = {
      filter: JSON.stringify({
        include: [
          {
            relation: 'profile',
            // scope: {
            //   include: [
            //     {
            //       relation: 'fileStorage',
            //       scope:{
            //         include:[
            //           {
            //             relation: 'fileStorage'
            //           }
            //         ]
            //       }
            //     }
            //   ]
            // }
          },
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
        ],
      })
    }

    return HttpClient.get<Manager>(`${API_ENDPOINTS.USERS}/${id}`, queryParams)
  }
}
