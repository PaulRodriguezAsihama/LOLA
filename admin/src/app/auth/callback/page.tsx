'use client'

// React Imports
import { Suspense, useEffect, useRef } from 'react'

// Next Imports
import { useRouter } from 'next/navigation'
import { useSearchParams } from 'next/navigation'

// Redux Imports
import { useDispatch } from 'react-redux'

// Type Imports
import { jwtDecode } from 'jwt-decode'
import type { LoginJWTResponse } from '@/types/types'

// Util Imports
import { setAuthCredentials } from '@/utils/auth-utils'
import { setUser } from '@/redux-store/slices/globalSlice'

// Config Imports
import { Routes } from '@/configs/routes'

const AuthCallbackContent = () => {
  const router = useRouter()
  const dispatch = useDispatch()
  const searchParams = useSearchParams()
  const processed = useRef(false)

  useEffect(() => {
    // El token puede reaparecer en los logs de StrictMode; solo se procesa una vez.
    if (processed.current) return
    processed.current = true

    const token = searchParams.get('token')

    if (!token) {
      router.replace(`${Routes.login}?error=missing_token`)
      return
    }

    try {
      setAuthCredentials(token)

      const decoded = jwtDecode<LoginJWTResponse & { type?: string }>(token)
      const role = String(decoded?.role || decoded?.type || '').trim().toUpperCase()

      dispatch(setUser({ id: decoded?.id, role: decoded?.role }))

      if (role === 'ADM' || role === 'ADMIN' || role === 'SUPER') {
        router.replace(Routes.dashboards)
      } else {
        router.replace('/dashboards/mis-inversiones')
      }
    } catch {
      router.replace(`${Routes.login}?error=invalid_token`)
    }
  }, [dispatch, router, searchParams])

  return null
}

const AuthCallback = () => (
  <Suspense fallback={null}>
    <AuthCallbackContent />
  </Suspense>
)

export default AuthCallback
