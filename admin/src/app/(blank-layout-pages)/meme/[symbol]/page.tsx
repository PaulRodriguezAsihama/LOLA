'use client'

import { useEffect } from 'react'
import { useParams } from 'next/navigation'

/** Redirects /meme/[symbol] in the admin to the public meme web app. */
export default function MemeRedirect() {
  const { symbol } = useParams<{ symbol: string }>()
  useEffect(() => {
    const base = process.env.NEXT_PUBLIC_MEME_WEB_URL?.replace(/\/$/, '') || 'http://localhost:3001'
    window.location.replace(`${base}/meme/${encodeURIComponent(String(symbol).toUpperCase())}`)
  }, [symbol])

  return (
    <div
      style={{
        display: 'grid',
        placeItems: 'center',
        height: '100dvh',
        fontFamily: 'system-ui, sans-serif',
        color: '#6b7490',
        background: '#FFF8E7',
      }}
    >
      <p>Redirigiendo a la página pública de memecoins…</p>
    </div>
  )
}