import { useMutation, useQuery, useQueryClient } from 'react-query'

import { API_ENDPOINTS } from './client/api-endpoints'
import {  ProjectPaginator, ProjectQueryOptions, UseCampaignStatsQueryProps } from '@/types/types'
import { projectClient } from './client/projects'
import { toast } from 'react-toastify'
import { mapPaginatorData2 } from '@/helpers/data-mappers2'
import { campaignsClient } from './client/campaigns'

export const useCampaignStatsQuery = ({ slug, startDate, endDate }: UseCampaignStatsQueryProps) => {
  const { data, error, isLoading } = useQuery<any, Error>([API_ENDPOINTS.PROJECTS,  { slug, startDate, endDate }], () =>
    campaignsClient.getstats( { slug, startDate, endDate })
  )

  return {
    stats: data,
    error,
    isLoading
  }
}
export const useCampaignInvestmentsQuery = ({ slug }: any) => {

  const { data, error, isLoading } = useQuery<any, Error>([API_ENDPOINTS.PROJECTS, { slug }], () =>
    campaignsClient.getInvestor({ slug }),
  {
    enabled: !!slug 
  }
  )

  return {
    stats: data?.data,
    error,
    isLoading
  }
}

export const useDeleteCampaignMutation = () => {
  const queryClient = useQueryClient()
  return useMutation(campaignsClient.deleteCampaign, {
    onSuccess: () => {
      toast.success('Eliminado correctamente')
    },
    onError: (error: any) => {
      const status = error?.response?.status
      if (status == 404) {
        toast.warning(`No se encuentra el archivo`)
        return
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries(API_ENDPOINTS.CAMPAIGNS)
    }
  })
}

export const useUpdateCampaignMutation = () => {
  const queryClient = useQueryClient()
  return useMutation(campaignsClient.patch, {
    onSuccess: async () => {
      toast.success('Campaña actualizada correctamente');
    },

    onError: (error: any) => {
      const status = error?.response?.status
      if (status == 409) {
        toast.warning(error?.response?.data?.error?.message)
        return
      } else {
        toast.warning('Error al actualizar')
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries(API_ENDPOINTS.PROJECTS)
    }
  })
}


export const useProjectsQuery = (options: Partial<ProjectQueryOptions>) => {
  const { data, error, isLoading } = useQuery<ProjectPaginator, Error>(
    [API_ENDPOINTS.USERS, options],
    ({ queryKey, pageParam }) => projectClient.getProjects(Object.assign({}, queryKey[1], pageParam)),
    
  )
  const totalItems = Number(data?.count) || 0;
  const perPage = options.limit || 10;
  const currentPage = options.page || 1;
  const paginatorInfo = mapPaginatorData2(totalItems, currentPage, perPage);
  return {
    projectsData: data?.data,
    paginatorInfo,
    error,
    isLoading
  }
}


export const useCreateCampaingMilestonesMutation = () => {
  const queryClient = useQueryClient()
  return useMutation(campaignsClient.campaignMilestone, {
    onSuccess: ()  => {
      // toast.success(t('Producto actualizado correctamente'));
    },

    onError: () => {
      toast.warning('Error al crear')
    },
    onSettled: () => {
      queryClient.invalidateQueries(API_ENDPOINTS.PROJECTS)
    }
  })
}
export const useCreateCampaingPaymentMutation = () => {
  const queryClient = useQueryClient()
  return useMutation(campaignsClient.campaignPayment, {
    onSuccess: ()  => {
      // toast.success(t('Producto actualizado correctamente'));
    },

    onError: () => {
      toast.warning('Error al crear')
    },
    onSettled: () => {
      queryClient.invalidateQueries(API_ENDPOINTS.PROJECTS)
    }
  })
}
export const useUpdateCampaingMilestonesMutation = () => {
  const queryClient = useQueryClient()
  return useMutation(campaignsClient.campaignMilestonePatch, {
    onSuccess: ()  => {
      // toast.success(t('Producto actualizado correctamente'));
    },

    onError: () => {
      toast.warning('Error al crear')
    },
    onSettled: () => {
      queryClient.invalidateQueries(API_ENDPOINTS.PROJECTS)
    }
  })
}
export const useUpdatePeriodicPaymentMutation = () => {
  const queryClient = useQueryClient()
  return useMutation(campaignsClient.campaignPeriodicPayment, {
    onSuccess: ()  => {
      // toast.success(t('Producto actualizado correctamente'));
    },

    onError: () => {
      toast.warning('Error al crear')
    },
    onSettled: () => {
      queryClient.invalidateQueries(API_ENDPOINTS.PROJECTS)
    }
  })
}

export const useUpdateCampaignsMutation = () => {
  const queryClient = useQueryClient()
  return useMutation(campaignsClient.patch, {
    onSuccess: async () => {
      // toast.success(t('Producto actualizado correctamente'));
    },

    onError: () => {
      toast.warning('Error al actualizar')
    },
    onSettled: () => {
      queryClient.invalidateQueries(API_ENDPOINTS.PROJECTS)
    }
  })
}


export const useDeleteProjectImageMutation = () => {
  const queryClient = useQueryClient()
  return useMutation(projectClient.deleteimagecompany, {
    onSuccess: () => {
      toast.success('Eliminado correctamente')
    },
    onError: (error: any) => {
      const status = error?.response?.status
      if (status == 404) {
        toast.warning(`No se encuentra el archivo`)
        return
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries(API_ENDPOINTS.PROJECTS)
    }
  })
}

export const useDeleteProjectDocumentMutation = () => {
  const queryClient = useQueryClient()
  return useMutation(projectClient.deleteDocumentProject, {
    onSuccess: () => {
      toast.success('Eliminado correctamente')
    },
    onError: (error: any) => {
      const status = error?.response?.status
      if (status == 404) {
        toast.warning(`No se encuentra el archivo`)
        return
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries(API_ENDPOINTS.PROJECTS)
    }
  })
}
export const useDeleteAuditDocumentMutation = () => {
  const queryClient = useQueryClient()
  return useMutation(projectClient.deleteAudit, {
    onSuccess: () => {
      toast.success('Eliminado correctamente')
    },
    onError: (error: any) => {
      const status = error?.response?.status
      if (status == 404) {
        toast.warning(`No se encuentra el archivo`)
        return
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries(API_ENDPOINTS.PROJECTS)
    }
  })
}
export const useDeletePaymentsMutation = () => {
  const queryClient = useQueryClient()
  return useMutation(projectClient.deletePayments, {
    onSuccess: () => {
      toast.success('Eliminado correctamente')
    },
    onError: (error: any) => {
      const status = error?.response?.status
      if (status == 404) {
        toast.warning(`No se encuentra el archivo`)
        return
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries(API_ENDPOINTS.PROJECTS)
    }
  })
}

