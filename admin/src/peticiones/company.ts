import { useMutation, useQueryClient } from 'react-query'
import { toast } from 'react-toastify'
import { companyClient } from './client/company'
import { API_ENDPOINTS } from './client/api-endpoints'

// export const useCompanyQuery = ({ slug, }: GetParams) => {
//     const { data, error, isLoading } = useQuery<Companie, Error>(
//       [API_ENDPOINTS.COMPANIES, { slug }],
//       () => companyClient.get5({ slug }),
//     );

//     return {
//       product: data,
//       error,
//       isLoading,
//     };
//   };

export const useUpdateCompanyMutation = () => {
  const queryClient = useQueryClient()
  return useMutation(companyClient.patch, {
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

export const useCreateCompanyMutation = () => {
  const queryClient = useQueryClient()
  return useMutation(companyClient.post, {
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

export const useUpdateCompanyImageMutation = () => {
  const queryClient = useQueryClient()
  return useMutation(companyClient.updateimagepatch, {
    onSuccess: async () => {
      toast.success('Actualizado correctamente')
    },

    onError: () => {
      toast.warning('Error al actualizar')
    },
    onSettled: () => {
      queryClient.invalidateQueries(API_ENDPOINTS.PROJECTS)
    }
  })
}

export const useDeleteCompanyImageMutation = () => {
  const queryClient = useQueryClient()
  return useMutation(companyClient.deleteimagecompany, {
    onSuccess: () => {
      toast.success('Eliminado correctamente')
    },
    onError: (error: any) => {
      const status = error?.response?.status
      if (status == 404) {
        toast.warning(`No se encuentra el miembro del equipo`)
        return
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries(API_ENDPOINTS.PROJECTS)
    }
  })
}

export const useCreateTeamMemberMutation = () => {
  const queryClient = useQueryClient()

  return useMutation(
    ({ formData, companyId }: { formData: FormData; companyId: string }) =>
      companyClient.createtTeamMemberform(formData, companyId),
    {
      onSuccess: () => {
        toast.success('Creado correctamente')
      },

      onError: (error: any) => {
        if (
          error?.response?.status === 400 ||
          error?.response?.status === 403 ||
          error?.response?.status === 404 ||
          error?.response?.status === 409 ||
          error?.response?.status === 422 ||
          error?.response?.status === 500
        ) {
          const errorDetails = error?.response?.data?.error?.message
          if (errorDetails) {
            toast.error(`${errorDetails}`)
          }
        } else {
          toast.error('Error al crear')
        }
      },
      onSettled: () => {
        queryClient.invalidateQueries(API_ENDPOINTS.PROJECTS)
      }
    }
  )
}
export const useCreateSelectTeamMemberMutation = () => {
  const queryClient = useQueryClient()

  return useMutation(
    ({ formData, companyId }: { formData: FormData; companyId: string }) =>
      companyClient.createtTeamMemberSelectedform(formData, companyId),
    {
      onSuccess: () => {
        toast.success('Creado correctamente')
      },

      onError: (error: any) => {
      
        if (
          error?.response?.status === 400 ||
          error?.response?.status === 403 ||
          error?.response?.status === 404 ||
          error?.response?.status === 409 ||
          error?.response?.status === 422 ||
          error?.response?.status === 500
        ) {
          const errorDetails = error?.response?.data?.error?.message

          if (errorDetails) {
            toast.error(`${errorDetails}`)
          }
        } else {
          toast.error('Error al crear')
        }
      },
      onSettled: () => {
        queryClient.invalidateQueries(API_ENDPOINTS.PROJECTS)
      }
    }
  )
}
