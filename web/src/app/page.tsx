'use client'

import Box from '@mui/material/Box'
import Grid from '@mui/material/Grid'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import Alert from '@mui/material/Alert'
import Link from 'next/link'
import { useMemeListQuery } from '@/lib/useMemeQuery'
import { Mascot } from '@/components/Mascot'
import { formatUsd, formatCompact } from '@/lib/format'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'

export default function HomePage() {
  const { memes, error, isLoading } = useMemeListQuery()

  return (
    <Box sx={{ minHeight: '100dvh', bgcolor: 'var(--mem-bg)' }}>
      <Header symbol="VACA" showNav={false} />
      <main>
        <Box sx={{ maxWidth: 1180, mx: 'auto', px: { xs: 2, md: 0 }, py: { xs: 6, md: 10 } }}>
          <Typography
            variant="h1"
            align="center"
            sx={{ fontSize: { xs: 44, md: 68 }, color: 'var(--mem-ink)', lineHeight: 1.05, mb: 2 }}
          >
            Memecoins 🐮
          </Typography>
          <Typography variant="h6" align="center" sx={{ color: 'var(--mem-accent)', fontWeight: 600, mb: 6 }}>
            Tokens meme respaldados por ganado real, en Solana.
          </Typography>

          {isLoading ? (
            <Box sx={{ display: 'grid', placeItems: 'center', py: 10 }}>
              <CircularProgress />
            </Box>
          ) : error ? (
            <Box sx={{ display: 'grid', placeItems: 'center', py: 6 }}>
              <Alert severity="error" sx={{ borderRadius: 3 }}>
                {(error as Error)?.message}
              </Alert>
            </Box>
          ) : memes.length === 0 ? (
            <Box sx={{ display: 'grid', placeItems: 'center', py: 6 }}>
              <Alert severity="info" sx={{ borderRadius: 3 }}>
                No hay memecoins publicadas todavía.
              </Alert>
            </Box>
          ) : (
            <Grid container spacing={3}>
              {memes.map((m) => {
                const raisedUsd = m.totalRaised / 10 ** 6
                const goalUsd = m.fundingGoal ? m.fundingGoal / 10 ** 6 : null
                return (
                  <Grid item xs={12} sm={6} md={4} key={m.symbol}>
                    <Box className="meme-card" sx={{ p: 3, height: '100%', display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                      <Box sx={{ display: 'flex', justifyContent: 'center' }}>
                        <Mascot mascotImage={m.mascotImage} alt={m.name} size={120} />
                      </Box>
                      <Box sx={{ textAlign: 'center' }}>
                        <Typography variant="h6" sx={{ fontWeight: 900 }}>
                          {m.name}
                        </Typography>
                        <Typography variant="caption" sx={{ color: 'var(--mem-muted)', fontWeight: 700 }}>
                          ${m.symbol}
                        </Typography>
                      </Box>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', typography: 'body2', fontWeight: 700 }}>
                        <span>{formatUsd(raisedUsd)}</span>
                        <span style={{ color: 'var(--mem-muted)' }}>
                          / {goalUsd !== null ? formatUsd(goalUsd) : '—'}
                        </span>
                      </Box>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', typography: 'caption', color: 'var(--mem-muted)', fontWeight: 700 }}>
                        <span>{m.progressPct}%</span>
                        <span>{formatCompact(m.holders)} holders</span>
                      </Box>
                      <Link href={`/meme/${m.symbol}`} style={{ textDecoration: 'none' }}>
                        <Button
                          fullWidth
                          variant="contained"
                          sx={{ bgcolor: 'var(--mem-accent)', color: 'var(--mem-bg)', borderRadius: 999, mt: 1, '&:hover': { bgcolor: 'var(--mem-accent-dark)' } }}
                        >
                          Ver página →
                        </Button>
                      </Link>
                    </Box>
                  </Grid>
                )
              })}
            </Grid>
          )}
        </Box>
      </main>
      <Footer meme={memes[0] ?? null} />
    </Box>
  )
}