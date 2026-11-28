import { useMutation, useQuery, useQueryClient } from 'react-query'
import { API_ENDPOINTS } from './client/api-endpoints'
import { useRouter } from 'next/navigation'
import Cookies from 'js-cookie'
import { Routes } from '@/configs/routes'
import { userClient } from './client/user'
import { ErrorResponse, Manager, UserPaginator, UserQueryOptions, WhoIam } from '@/types/types'
import { toast } from 'react-toastify'
import { mapPaginatorData2 } from '@/helpers/data-mappers2'
import { AxiosError } from 'axios'
import { setAuthCredentials } from '@/utils/auth-utils'

export function useLogin() {
  const queryClient = useQueryClient()
  const router = useRouter()

  return useMutation(userClient.login, {
    onSuccess: (data) => {
      // Save token to cookies
      if (data?.token) {
        setAuthCredentials(data.token)
      }
      toast.success('Inicio de sesión exitoso', {
        toastId: 'login-success',
      });
    },
    onError: (error: AxiosError<any>) => {
      if (error.response?.data?.error?.statusCode == 401) {
        toast.warning('Correo electrónico o contraseña inválidos')
      } else {
        if (error.response?.data?.error?.statusCode === 423) {
          toast.warning('Cuenta no verificada')
        } else {
          if (error.response?.data?.error?.statusCode === 403) {
            toast.warn('Está utilizando una contraseña antigua')
          } else {
            toast.warning('Error al iniciar sesión')
          }
        }
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries(API_ENDPOINTS.LOGIN)
    }
  })
}
export const useLogoutMutation = () => {
  const router = useRouter()

  return useMutation(userClient.logout, {
    onSuccess: () => {
      Cookies.remove('AUTH_CRED', { path: '/' })
      Cookies.remove('googleUserData', { path: '/' })
      router.replace(Routes.login)
    }
  })
}

export const useWhoIAmQuery = () => {
  const { data, error, isLoading } = useQuery<WhoIam, Error>([API_ENDPOINTS.WHOAMI], () => userClient.whoami())
  return {
    idData: data?.id,
    error,
    isLoading
  }
}

export const useUserQuery = ({ id }: { id: string }, options?: { enabled?: boolean }) => {
  const { data, error, isLoading } = useQuery<Manager, Error>(
    [API_ENDPOINTS.USERS, id],
    () => userClient.getUser1({ id }),
    {
      enabled: options?.enabled ?? true
    }
  )
  return {
    userData: data,
    error,
    isLoading
  }
}
export const useUsersQuery = (options: Partial<UserQueryOptions>) => {
  const { data, error, isLoading } = useQuery<UserPaginator, Error>(
    [API_ENDPOINTS.USERS, options],
    ({ queryKey, pageParam }) => userClient.getUsers(Object.assign({}, queryKey[1], pageParam))
  )
  const totalItems = Number(data?.count) || 0
  const perPage = options.limit || 10
  const currentPage = options.page || 1
  const paginatorInfo = mapPaginatorData2(totalItems, currentPage, perPage)
  return {
    usersData: data?.data,
    paginatorInfo,
    error,
    isLoading
  }
}
export const useUsersSelectQuery = (options: Partial<UserQueryOptions>) => {
  const { data, error, isLoading } = useQuery<UserPaginator, Error>(
    [API_ENDPOINTS.USERS, options],
    ({ queryKey, pageParam }) => userClient.getUsersSimple(Object.assign({}, queryKey[1], pageParam))
  )
  const totalItems = Number(data?.count) || 0
  const perPage = options.limit || 10
  const currentPage = options.page || 1
  const paginatorInfo = mapPaginatorData2(totalItems, currentPage, perPage)
  return {
    usersData: data?.data,
    paginatorInfo,
    error,
    isLoading
  }
}

export const useUpdateUserMutation = () => {
  const queryClient = useQueryClient()
  return useMutation(userClient.update, {
    onSuccess: () => {
      toast.success('Usuario actualizado')
    },
    onError: error => {
      toast.warning('Error al actualizar')
      console.log(error)
    },
    onSettled: () => {
      queryClient.invalidateQueries(API_ENDPOINTS.WHOAMI)
      queryClient.invalidateQueries(API_ENDPOINTS.USERS)
    }
  })
}
export const useUpdateUserVerifyMutation = () => {
  const queryClient = useQueryClient()
  return useMutation(userClient.verify, {
    onSuccess: (data, variables) => {
      if (variables.input.accepted) {
        toast.success('Correo enviado exitosamente')
      } else {
        toast.warning('Verificación denegada')
      }
    },
    onError: error => {
      toast.warning('Error al actualizar')
      console.log(error)
    },
    onSettled: () => {
      queryClient.invalidateQueries(API_ENDPOINTS.WHOAMI)
      queryClient.invalidateQueries(API_ENDPOINTS.USERS)
    }
  })
}
export const useUpdateUserRoleMutation = () => {
  const queryClient = useQueryClient()
  return useMutation(userClient.verifyrole, {
    onSuccess: () => {
      toast.success('Rol de usuario actualizado')
    },
    onError: error => {
      toast.warning('Error al actualizar')
      console.log(error)
    },
    onSettled: () => {
      queryClient.invalidateQueries(API_ENDPOINTS.WHOAMI)
      queryClient.invalidateQueries(API_ENDPOINTS.USERS)
    }
  })
}

export function useSignup() {
  return useMutation(userClient.signup, {
    onSuccess: () => {
      toast.success('Registro exitoso. Revisa tu correo para verificar tu cuenta.')
    },
    onError: (error: AxiosError<any>) => {
      const message = error.response?.data?.error?.message
      if (message?.includes('already exists')) {
        toast.warning('El correo ya está registrado')
      } else {
        toast.warning('Error al registrarse. Intenta de nuevo.')
      }
    },
  })
}

export const useForgetPasswordMutation = () => {
  return useMutation(userClient.forgetPassword, {
    onSuccess: () => {
      toast.success('Revise su correo para restablecer su contraseña');
    },
    onError: () => {
      toast.error('No se pudo enviar el correo');
    },
  });
};

export const useChangePasswordMutation = () => {
  return useMutation(userClient.changePassword, {
    onSuccess: () => {
      toast.success('Contraseña cambiada exitosamente');
    },
    onError: (data: ErrorResponse) => {
      
      if (data?.response?.data?.error?.message == 'Wrong old password') {
        toast.warn('La contraseña actual no es la correcta');
      } else {
        if (
          data?.response?.data?.error?.message == 'Obsolete password'
        ) {
          toast.warn('No se puede utilizar a una contraseña antigua');
        }else{
          toast.warn('Error al actualizar la contraseña');
        }
      }
    },
  });
};
