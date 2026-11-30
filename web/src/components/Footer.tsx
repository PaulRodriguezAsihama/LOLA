'use client'

import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import IconButton from '@mui/material/IconButton'
import type { MemeTokenSummary } from '@/lib/memeClient'

export function Footer({ meme }: { meme: MemeTokenSummary | null }) {
  const socials = (meme?.socials ?? {}) as Record<string, unknown>
  const xHandle = typeof socials.x === 'string' ? socials.x : ''
  const telegram = typeof socials.telegram === 'string' ? socials.telegram : ''
  const twitterUrl = xHandle
    ? /^https?:/i.test(xHandle)
      ? xHandle
      : `https://x.com/${xHandle.replace(/^@/, '')}`
    : null
  const telegramUrl = telegram
    ? /^https?:/i.test(telegram)
      ? telegram
      : `https://t.me/${telegram.replace(/^@/, '')}`
    : null

  return (
    <Box
      component="footer"
      sx={{
        mt: { xs: 6, md: 10 },
        py: 5,
        px: { xs: 2, md: 0 },
        background: 'var(--mem-bg-soft)',
        color: 'var(--mem-muted)',
        borderTop: '1px solid var(--mem-line)',
        textAlign: 'center',
      }}
    >
      <Box sx={{ mb: 2, fontSize: 34 }}>🐮</Box>
      <Typography variant="h6" sx={{ color: 'var(--mem-ink)', fontWeight: 800, mb: 1 }}>
        {(meme?.name ?? '').toUpperCase()} · ${meme?.symbol ?? ''}
      </Typography>
      {meme?.tagline && (
        <Typography sx={{ mb: 2, fontWeight: 600 }}>{meme.tagline}</Typography>
      )}

      <Box sx={{ display: 'flex', justifyContent: 'center', gap: 1.5, mb: 3 }}>
        {twitterUrl && (
          <IconButton
            component="a"
            href={twitterUrl}
            target="_blank"
            rel="noreferrer"
            aria-label="X / Twitter"
            sx={{ color: 'var(--mem-purple-light)', border: '1px solid var(--mem-purple)', '&:hover': { bgcolor: 'rgba(121,85,255,0.12)' } }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
              <path d="M18.9 1.15h3.68l-8.04 9.19L24 22.85h-7.41l-5.8-7.58-6.64 7.58H.47l8.6-9.83L0 1.15h7.6l5.24 6.93 6.06-6.93Zm-1.29 19.5h2.04L6.49 3.24H4.3l13.31 17.41Z" />
            </svg>
          </IconButton>
        )}
        {telegramUrl && (
          <IconButton
            component="a"
            href={telegramUrl}
            target="_blank"
            rel="noreferrer"
            aria-label="Telegram"
            sx={{ color: 'var(--mem-purple-light)', border: '1px solid var(--mem-purple)', '&:hover': { bgcolor: 'rgba(121,85,255,0.12)' } }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
              <path d="M9.04 15.59 8.8 19.1c.38 0 .55-.17.76-.37l1.82-1.73 3.78 2.78c.7.38 1.19.18 1.38-.64l2.5-11.73c.22-.96-.37-1.34-1.02-1.1L2.9 9.72c-.97.38-.96.92-.18 1.16l4.75 1.47L10 17.06l5.32-3.35-1.24-1.17-5.04 3.05Z" />
            </svg>
          </IconButton>
        )}
      </Box>

      <Typography variant="body2" sx={{ maxWidth: 720, mx: 'auto', mb: 1 }}>
        Comprar memecoins conlleva riesgo. Respaldado por {typeof meme?.herd?.count === 'number' ? meme.herd.count : 'un rebaño'} de vacas reales, pero esto
        no es asesoría financiera.
      </Typography>
      <Typography variant="caption" sx={{ color: 'var(--mem-muted)', letterSpacing: '0.06em' }}>
        Powered by CattleToken · {meme?.cluster ?? 'devnet'} · SMART MEMECOIN
      </Typography>
    </Box>
  )
}