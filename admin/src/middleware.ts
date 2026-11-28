import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

const LEGACY_DASHBOARD_PREFIXES = [
  '/dashboards/proyectos',
  '/dashboards/noticias',
  '/dashboards/recaudaciones',
  '/dashboards/noticiastoken',
]

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  const shouldRedirectLegacyDashboard = LEGACY_DASHBOARD_PREFIXES.some(prefix =>
    pathname === prefix || pathname.startsWith(`${prefix}/`)
  )

  if (shouldRedirectLegacyDashboard) {
    const url = request.nextUrl.clone()
    url.pathname = '/dashboards/solana-campaigns'
    url.search = ''

    return NextResponse.redirect(url)
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/dashboards/:path*'],
}
