
import axios from 'axios'
import Cookies from 'js-cookie'
import { store } from '@/redux-store'
import { clearUser } from '@/redux-store/slices/globalSlice'

import { setAuthCredentials } from '@/utils/auth-utils'

const REST_API_ENDPOINT = process.env.NEXT_PUBLIC_REST_API_ENDPOINT ?? ''

if (!REST_API_ENDPOINT && typeof window !== 'undefined') {
  console.error(
    'Falta NEXT_PUBLIC_REST_API_ENDPOINT en el build. Las peticiones al backend no podrán completarse. Revisa admin/.env.local o los build args del Dockerfile.'
  )
}

const Axios = axios.create({
  baseURL: REST_API_ENDPOINT,
  timeout: 1200000,
  headers: {
    'Content-Type': 'application/json'
  }
})

const AUTH_CRED = process.env.NEXT_PUBLIC_AUTH_CRED ?? 'AUTH_CRED'

Axios.interceptors.request.use(config => {
  const cookies = Cookies.get(AUTH_CRED)
  let token = ''
  if (cookies) {
    token = JSON.parse(cookies)['token']
  }
  // @ts-ignore
  config.headers = {
    ...config.headers,
    Authorization: `Bearer ${token}`
  }

  return config
})

Axios.interceptors.response.use(
  (response) => {
    const token = response.headers['x-new-token'];
    if(token) {
      setAuthCredentials(token);
    }

    return response;
  },
  async error => {
    const { response } = error;
    
    if (
      (response?.status === 401 ) &&
      response?.data?.error?.name === 'UnauthorizedError' &&
      response?.data?.error?.message?.includes('jwt expired')
    ) {
      Cookies.remove(AUTH_CRED, { path: '/' });

      if (typeof window !== 'undefined') {
        window.location.href = '/login'; 
        store.dispatch(clearUser());
      }
    }

    return Promise.reject(error);
  }
);


const AxiosMultipart = axios.create({
  baseURL: REST_API_ENDPOINT,
  timeout: 120000,
  headers: {
    'Content-Type': 'multipart/form-data'
  }
})

AxiosMultipart.interceptors.request.use(config => {
  const cookies = Cookies.get(AUTH_CRED)
  let token = ''
  if (cookies) {
    token = JSON.parse(cookies)['token']
  }
  // @ts-ignore
  config.headers = {
    ...config.headers,
    Authorization: `Bearer ${token}`
  }
  return config
})



export class HttpClient {
  static async get<T>(url: string, params?: unknown) {
    const response = await Axios.get<T>(url, { params })
    return response.data
  }

  static async getFile(url: string, signal: AbortSignal): Promise<Blob> {
    const response = await Axios.get<Blob>(url, { responseType: 'blob', signal })
    return response.data
  }

  static async post<T>(url: string, data: unknown, options?: any) {
    const response = await Axios.post<T>(url, data, options)
    return response.data
  }

  static async put<T>(url: string, data: unknown) {
    const response = await Axios.put<T>(url, data)
    return response.data
  }

  static async delete<T>(url: string, options?: any) {
    const response = await Axios.delete<T>(url, options)
    return response.data
  }

  static async patch<T>(url: string, data: unknown) {
    const response = await Axios.patch<T>(url, data)
    return response.data
  }

  static async patchimage<T>(url: string, data: FormData) {
    const response = await AxiosMultipart.patch<T>(url, data)
    return response.data
  }

  static async postform<T>(url: string, data: unknown, options?: any) {
    const response = await AxiosMultipart.post<T>(url, data, options)
    return response.data
  }
  static async patchform<T>(url: string, data: unknown, options?: any) {
    const response = await AxiosMultipart.patch<T>(url, data, options)
    return response.data
  }
}
