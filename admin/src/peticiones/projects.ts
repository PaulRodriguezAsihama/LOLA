import { useMutation, useQuery, useQueryClient } from 'react-query'

import { API_ENDPOINTS } from './client/api-endpoints'
import { GetParams, ProjectPaginator, ProjectQueryOptions } from '@/types/types'
import { projectClient } from './client/projects'
import { toast } from 'react-toastify'
import { mapPaginatorData2 } from '@/helpers/data-mappers2'

export const useProjectQuery = ({ slug }: GetParams) => {
  const { data, error, isLoading } = useQuery<any, Error>([API_ENDPOINTS.PROJECTS, { slug }], () =>
    projectClient.getProject({ slug })
  )

  return {
    project: data,
    error,
    isLoading
  }
}
export const useProjectNoticeQuery = ({ slug }: GetParams) => {
  const { data, error, isLoading } = useQuery<any, Error>([API_ENDPOINTS.PROJECTS, { slug }], () =>
    projectClient.getProject1({ slug })
  )

  return {
    project: data,
    error,
    isLoading
  }
}

export const useProjectsQuery = (options: Partial<ProjectQueryOptions>) => {
  const { data, error, isLoading } = useQuery<ProjectPaginator, Error>(
    [API_ENDPOINTS.USERS, options],
    ({ queryKey, pageParam }) => projectClient.getProjects(Object.assign({}, queryKey[1], pageParam))
  )
  const totalItems = Number(data?.count) || 0
  const perPage = options.limit || 10
  const currentPage = options.page || 1
  const paginatorInfo = mapPaginatorData2(totalItems, currentPage, perPage)
  return {
    projectsData: data?.data,
    paginatorInfo,
    error,
    isLoading
  }
}
export const usePaletteQuery = (options: Partial<ProjectQueryOptions>) => {
  const { data, error, isLoading } = useQuery<ProjectPaginator, Error>(
    [API_ENDPOINTS.PALETTES, options],
    ({ queryKey, pageParam }) => projectClient.getPalette(Object.assign({}, queryKey[1], pageParam))
  )
  const totalItems = Number(data?.count) || 0
  const perPage = options.limit || 10
  const currentPage = options.page || 1
  const paginatorInfo = mapPaginatorData2(totalItems, currentPage, perPage)
  return {
    paletteData: data?.data,
    paginatorInfo,
    error,
    isLoading
  }
}
export const useFontsQuery = (options: Partial<ProjectQueryOptions>) => {
  const { data, error, isLoading } = useQuery<ProjectPaginator, Error>(
    [API_ENDPOINTS.FONTS, options],
    ({ queryKey, pageParam }) => projectClient.getFont(Object.assign({}, queryKey[1], pageParam))
  )
  const totalItems = Number(data?.count) || 0
  const perPage = options.limit || 10
  const currentPage = options.page || 1
  const paginatorInfo = mapPaginatorData2(totalItems, currentPage, perPage)
  return {
    fontkindData: data?.data,
    paginatorInfo,
    error,
    isLoading
  }
}

export const useCreateProjectMutation = () => {
  const queryClient = useQueryClient()
  return useMutation(projectClient.post, {
    onSuccess: () => {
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

export const useUpdateProjectMutation = () => {
  const queryClient = useQueryClient()
  return useMutation(projectClient.patch, {
    onSuccess: async () => {
      // toast.success(t('Producto actualizado correctamente'));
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

export const useUpdateProjectPublishMutation = () => {
  const queryClient = useQueryClient()
  return useMutation(projectClient.patchpublish, {
    onSuccess: async () => {
      // toast.success(t('Producto actualizado correctamente'));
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
export const useUpdateTokensMutation = () => {
  const queryClient = useQueryClient()
  return useMutation(projectClient.patchToken, {
    onSuccess: async () => {
      // toast.success(t('Producto actualizado correctamente'));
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

export const useUpdateProjectImageMutation = () => {
  const queryClient = useQueryClient()
  return useMutation(projectClient.postimagepatch, {
    onSuccess: async () => {
      // toast.success('Actualizado correctamente')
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
      } else {
        if (status == 409) {
          toast.warning(error?.response?.data?.error?.message)
          return
        } else {
          toast.warning('Error al actualizar')
        }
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
      } else {
        if (status == 409) {
          toast.warning(error?.response?.data?.error?.message)
          return
        } else {
          toast.warning('Error al eliminar')
        }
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
export const useDeleteMilestonesMutation = () => {
  const queryClient = useQueryClient()
  return useMutation(projectClient.deleteMilestones, {
    onSuccess: () => {
      toast.success('Eliminado correctamente')
    },
    onError: (error: any) => {
      const status = error?.response?.status
      if (status == 404) {
        toast.warning(`No se encuentra el archivo`)
        return
      } else {
        if (status == 409) {
          toast.warning(error?.response?.data?.error?.message)
          return
        } else {
          toast.warning('Error al eliminar')
        }
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries(API_ENDPOINTS.PROJECTS)
    }
  })
}
export const useDeleteProjectMutation = () => {
  const queryClient = useQueryClient()
  return useMutation(projectClient.delete, {
    onSuccess: () => {
      toast.success('Eliminado correctamente')
    },
    onError: (error: any) => {
      const status = error?.response?.status
      if (status == 404) {
        toast.warning(`No se encuentra el proyecto`)
        return
      } else {
        if (status == 409) {
          toast.warning(error?.response?.data?.error?.message)
          return
        } else {
          toast.warning('Error al eliminar')
        }
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries(API_ENDPOINTS.PROJECTS)
    }
  })
}

export const useArchivedProjectsQuery = (options: Partial<ProjectQueryOptions>) => {
  const { data, error, isLoading } = useQuery<ProjectPaginator, Error>(
    [API_ENDPOINTS.PROJECTS_ADMIN, 'archived', options],
    ({ queryKey, pageParam }) => projectClient.getArchivedProjects(Object.assign({}, queryKey[2], pageParam))
  )

  return {
    archivedData: data?.data,
    paginatorInfo: {
      totalItems: Number(data?.count) || 0,
      perPage: options.limit || 10,
      currentPage: options.page || 1,
    },
    error,
    isLoading
  }
}

export const useSoftDeleteProjectMutation = () => {
  const queryClient = useQueryClient()
  return useMutation(projectClient.softDeleteProject, {
    onSuccess: () => {
      toast.success('Proyecto marcado para eliminación')
    },
    onError: (error: any) => {
      const status = error?.response?.status
      if (status == 404) {
        toast.warning('No se encuentra el proyecto')
        return
      }
      if (status == 409) {
        toast.warning(error?.response?.data?.error?.message)
        return
      }
      toast.warning('No fue posible marcar el proyecto para eliminación')
    },
    onSettled: () => {
      queryClient.invalidateQueries(API_ENDPOINTS.PROJECTS_ADMIN)
      queryClient.invalidateQueries([API_ENDPOINTS.PROJECTS])
    }
  })
}

export const useRestoreProjectMutation = () => {
  const queryClient = useQueryClient()
  return useMutation(projectClient.restoreProject, {
    onSuccess: () => {
      toast.success('Proyecto restaurado')
    },
    onError: (error: any) => {
      const status = error?.response?.status
      if (status == 404) {
        toast.warning('No se encuentra un proyecto eliminado con ese id')
        return
      }
      toast.warning('No fue posible restaurar el proyecto')
    },
    onSettled: () => {
      queryClient.invalidateQueries(API_ENDPOINTS.PROJECTS_ADMIN)
      queryClient.invalidateQueries([API_ENDPOINTS.PROJECTS])
    }
  })
}

export const useHardDeleteProjectMutation = () => {
  const queryClient = useQueryClient()
  return useMutation(projectClient.hardDeleteProject, {
    onSuccess: () => {
      toast.success('Proyecto eliminado permanentemente')
    },
    onError: (error: any) => {
      const status = error?.response?.status
      if (status == 404) {
        toast.warning('No se encuentra un proyecto eliminado para borrado permanente')
        return
      }
      if (status == 409) {
        toast.warning(error?.response?.data?.error?.message)
        return
      }
      toast.warning('No fue posible eliminar el proyecto permanentemente')
    },
    onSettled: () => {
      queryClient.invalidateQueries(API_ENDPOINTS.PROJECTS_ADMIN)
      queryClient.invalidateQueries([API_ENDPOINTS.PROJECTS])
    }
  })
}
