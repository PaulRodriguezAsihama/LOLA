'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'
import Cookies from 'js-cookie'
import { useRouter } from 'next/navigation'

export function AuthWatcher() {
  const router = useRouter()
  const pathname = usePathname()
  const cookie = Cookies.get('AUTH_CRED')

  useEffect(() => {
    // Don't redirect on public pages
    if (pathname === '/login' || pathname === '/register' || pathname === '/forgot-password') {
      return
    }

    if (!cookie) {
      router.push('/login')
    }
  }, [cookie, router, pathname])

  return null 
}
