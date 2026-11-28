'use client'

import { useEffect } from 'react'
import Cookies from 'js-cookie'
import { Routes } from '@/configs/routes'
import { useRouter } from 'next/navigation'

const AUTH_CRED = process.env.NEXT_PUBLIC_AUTH_CRED ?? 'AUTH_CRED'
const INACTIVITY_TIME = 20 * 60 * 1000

let inactivityTimeout: NodeJS.Timeout

export function useInactivityTimeout() {
  const router = useRouter()

  useEffect(() => {
    function resetInactivityTimer() {
      clearTimeout(inactivityTimeout)
      inactivityTimeout = setTimeout(() => {
        Cookies.remove(AUTH_CRED, { path: '/' })
        router.push(Routes.login)
      }, INACTIVITY_TIME)
    }

    const events = ['mousemove', 'keydown', 'scroll', 'click']
    const resetTimer = () => resetInactivityTimer()

    events.forEach(event => window.addEventListener(event, resetTimer))

    resetInactivityTimer()

    return () => {
      events.forEach(event => window.removeEventListener(event, resetTimer))
      clearTimeout(inactivityTimeout)
    }
  }, [router])
}
