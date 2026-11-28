import { useMutation, useQuery, useQueryClient } from 'react-query'

import { API_ENDPOINTS } from './client/api-endpoints'
import { GetParams} from '@/types/types'
import { projectClient } from './client/projects'
import { toast } from 'react-toastify'
import { newsClient } from './client/news'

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
export const useGetNewsQuery = ({ slug }: GetParams) => {
  const { data, error, isLoading } = useQuery<any, Error>([API_ENDPOINTS.NEWS, { slug }], () =>
    newsClient.getNews({ slug })
  )

  return {
    news: data?.data,
    error,
    isLoading
  }
}
export const useGetNewQuery = ({ slug }: GetParams) => {
  const { data, error, isLoading } = useQuery<any, Error>([API_ENDPOINTS.NEWS, { slug }], () =>
    newsClient.getNew({ slug })
  )

  return {
    news: data,
    error,
    isLoading
  }
}
export const useGetNewsAdminQuery = ({ slug }: GetParams) => {
  const { data, error, isLoading } = useQuery<any, Error>([API_ENDPOINTS.NEWSADMIN, { slug }], () =>
    newsClient.getNewsAdmin({ slug })
  )

  return {
    news: data?.data,
    error,
    isLoading
  }
}

export const useCreateNewMutation = () => {
  const queryClient = useQueryClient()

  return useMutation(({ formData }: { formData: FormData }) => newsClient.createNewform(formData), {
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
      queryClient.invalidateQueries(API_ENDPOINTS.NEWS)
    }
  })
}

export const useCreateNewActualMutation = () => {
  const queryClient = useQueryClient()
  return useMutation(newsClient.post, {
    onSuccess: async () => {
      // toast.success(t('Producto actualizado correctamente'));
    },

    onError: () => {
      toast.warning('Error al crear')
    },
    onSettled: () => {
      queryClient.invalidateQueries(API_ENDPOINTS.NEWS)
    }
  })
}

export const useUpdateNewMutation = () => {
  const queryClient = useQueryClient()

  return useMutation(({ id, formData }: { id:any ,formData: FormData }) => newsClient.patchNewform(id,formData), {
    onSuccess: () => {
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
      queryClient.invalidateQueries(API_ENDPOINTS.NEWSADMIN)
    }
  })
}
export const useUpdateNew1Mutation = () => {
  const queryClient = useQueryClient()

  return useMutation(({ id, formData }: { id:any ,formData: FormData }) => newsClient.patchNewform(id,formData), {
    onSuccess: () => {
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
      queryClient.invalidateQueries(API_ENDPOINTS.NEWS)
    }
  })
}

export const useDeleteNewMutation = () => {
  const queryClient = useQueryClient()
  return useMutation(newsClient.delete, {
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
      queryClient.invalidateQueries(API_ENDPOINTS.NEWS)
    }
  })
}
export const usePatchPublishNewMutation = () => {
  const queryClient = useQueryClient()
  return useMutation(newsClient.patchPublish, {
    onSuccess: () => {
      toast.success('Publicado correctamente')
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
          toast.warning('Error al publicar')
        }
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries(API_ENDPOINTS.NEWS)
    }
  })
}
