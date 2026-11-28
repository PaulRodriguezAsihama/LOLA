'use client'

import Box from '@mui/material/Box'
import CircularProgress from '@mui/material/CircularProgress'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import { Header } from '@/components/Header'
import { Hero } from '@/components/Hero'
import { StatsBand } from '@/components/StatsBand'
import { HowToBuy } from '@/components/HowToBuy'
import { Tokenomics } from '@/components/Tokenomics'
import { Footer } from '@/components/Footer'
import { Mascot } from '@/components/Mascot'
import { useMemeTokenQuery } from '@/lib/useMemeQuery'

export function MemePage({ symbol }: { symbol: string }) {
  const { meme, error, isLoading, refetch } = useMemeTokenQuery(symbol)

  if (isLoading) {
    return (
      <LoadingShell symbol={symbol}>
        <CircularProgress color="primary" />
      </LoadingShell>
    )
  }

  if (error || !meme) {
    return (
      <LoadingShell symbol={symbol} full>
        <Mascot size={160} />
        <Alert severity="error" sx={{ borderRadius: 3, maxWidth: 460, mt: 3 }}>
          No se pudo cargar la memecoin{' '}
          <strong>${symbol.toUpperCase()}</strong>: {(error as Error)?.message || 'no encontrada'}
        </Alert>
        <Button href="/" variant="outlined" sx={{ mt: 3, borderRadius: 999, px: 4 }}>
          ← Volver al listado
        </Button>
      </LoadingShell>
    )
  }

  const handleInvested = () => {
    void refetch().catch(() => {})
  }

  return (
    <Box sx={{ minHeight: '100dvh', bgcolor: 'var(--mem-bg)' }}>
      <Header symbol={meme.symbol} />
      <main>
        <Hero meme={meme} />
        <Box sx={{ maxWidth: 1180, mx: 'auto', px: { xs: 0, md: 0 } }}>
          <StatsBand meme={meme} />
          <HowToBuy meme={meme} onInvested={handleInvested} />
          <Tokenomics meme={meme} />
        </Box>
      </main>
      <Footer meme={meme} />
    </Box>
  )
}

function LoadingShell({
  symbol,
  children,
  full = false,
}: {
  symbol: string
  children: React.ReactNode
  full?: boolean
}) {
  return (
    <Box sx={{ minHeight: '100dvh', bgcolor: 'var(--mem-bg)' }}>
      <Header symbol={symbol} />
      <Box
        sx={{
          minHeight: full ? 'calc(100dvh - 72px)' : '60dvh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          px: 2,
          textAlign: 'center',
        }}
      >
        <Typography variant="h3" sx={{ color: 'var(--mem-ink)', mb: 2 }}>
          ${symbol.toUpperCase()}
        </Typography>
        {children}
      </Box>
    </Box>
  )
}