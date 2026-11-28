import { useMutation, useQueryClient } from 'react-query'

import { API_ENDPOINTS } from './client/api-endpoints'
import { toast } from 'react-toastify'
import { teamMembersClient } from './client/teamMember'

// export const useProjectQuery = ({ slug }: GetParams) => {
//   const { data, error, isLoading } = useQuery<any, Error>([API_ENDPOINTS.PROJECTS, { slug }], () =>
//     projectClient.getProject({ slug })
//   )

//   return {
//     project: data,
//     error,
//     isLoading
//   }
// }
export const useUpdateTeamMemberMutation = () => {
  const queryClient = useQueryClient()
  return useMutation(teamMembersClient.update, {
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
export const useUpdateTeamMemberSelectedMutation = () => {
  const queryClient = useQueryClient()
  return useMutation(teamMembersClient.updateSelected, {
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

export const useDeleteTeamMemberMutation = () => {
  const queryClient = useQueryClient()
  return useMutation(teamMembersClient.delete, {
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

export const useUpdateTeamMemberImageMutation = () => {
  const queryClient = useQueryClient()
  return useMutation(teamMembersClient.updateimagepatch, {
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
