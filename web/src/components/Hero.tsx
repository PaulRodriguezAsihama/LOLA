'use client'

import Box from '@mui/material/Box'
import Grid from '@mui/material/Grid'
import Typography from '@mui/material/Typography'
import LinearProgress from '@mui/material/LinearProgress'
import Button from '@mui/material/Button'
import { Countdown } from '@/components/Countdown'
import { Mascot } from '@/components/Mascot'
import { formatUsd, formatCompact, formatNumber } from '@/lib/format'
import type { MemeTokenSummary } from '@/lib/memeClient'

export function Hero({ meme }: { meme: MemeTokenSummary | null }) {
  if (!meme) return null

  const raisedUsd = meme.totalRaised / 10 ** 6
  const goalUsd = meme.fundingGoal ? meme.fundingGoal / 10 ** 6 : null
  const goalLabel = goalUsd !== null ? formatUsd(goalUsd) : '—'
  const progress = Math.min(100, meme.progressPct || 0)
  const herdCount = typeof meme.herd?.count === 'number' ? meme.herd.count : null
  const campaignStatusLabels: Record<string, string> = {
    draft: 'Borrador',
    collateral_pending: 'Colateral pendiente',
    active: 'Fundraising live',
    partial_success: 'Meta mínima alcanzada',
    success: 'Meta alcanzada',
    settlement_pending: 'Liquidación pendiente',
    settled: 'Finalizada',
    failed: 'No alcanzó la meta',
    cancelled: 'Cancelada',
  }
  const statusLabel = meme.state
    ? campaignStatusLabels[meme.state] ?? `Estado: ${meme.state}`
    : 'Estado no disponible'

  return (
    <Box
      component="section"
      className="meme-grid-bg"
      sx={{ py: { xs: 6, md: 10 }, px: { xs: 2, md: 0 } }}
    >
      <Grid container spacing={{ xs: 4, md: 6 }} alignItems="center">
        <Grid item xs={12} md={6}>
          <Box sx={{ maxWidth: 560, mx: 'auto', textAlign: { xs: 'center', md: 'left' } }}>
            <Box sx={{ display: 'flex', gap: 1, justifyContent: { xs: 'center', md: 'flex-start' }, mb: 3, flexWrap: 'wrap' }}>
              <span className={`meme-chip meme-status-${meme.state ?? 'unknown'}`}>
                {meme.state === 'active' ? <span className="meme-pulse-dot" /> : <span className="meme-status-dot" />}
                {statusLabel}
              </span>
              <span className="meme-chip">Solana</span>
              <span className="meme-chip">Respaldo ganadero</span>
            </Box>

            <Typography
              variant="h1"
              sx={{
                fontSize: { xs: 52, sm: 72, md: 84 },
                lineHeight: 1,
                color: 'var(--mem-ink)',
                mb: 2,
              }}
            >
              {meme.name}
            </Typography>

            <Typography
              variant="h5"
              sx={{ color: 'var(--mem-accent)', fontWeight: 600, mb: 3, maxWidth: 460, mx: { xs: 'auto', md: 0 } }}
            >
              {meme.tagline ||
                `The ${meme.symbol} memecoin backed by real cattle. Stake your claim on the herd.`}
            </Typography>

            {/* Progress */}
            <Box sx={{ mb: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <Typography variant="h6" sx={{ fontWeight: 800 }}>
                {formatUsd(raisedUsd)} raised
              </Typography>
              <Typography variant="body2" sx={{ color: 'var(--mem-muted)', fontWeight: 700 }}>
                goal {goalLabel}
              </Typography>
            </Box>
            <LinearProgress
              variant="determinate"
              value={progress}
              sx={{
                height: 16,
                borderRadius: 99,
                bgcolor: 'rgba(11,35,65,0.10)',
                '& .MuiLinearProgress-bar': {
                  background: 'linear-gradient(90deg, var(--mem-accent), var(--mem-banana))',
                  borderRadius: 99,
                },
              }}
            />
            <Box sx={{ mt: 0.75, display: 'flex', justifyContent: 'space-between' }}>
              <Typography variant="caption" sx={{ fontWeight: 700, color: 'var(--mem-muted)' }}>
                {progress}% complete
              </Typography>
              <Typography variant="caption" sx={{ fontWeight: 700, color: 'var(--mem-muted)' }}>
                {formatCompact(meme.holders)} holders
              </Typography>
            </Box>

            <Box sx={{ mt: 3 }}>
              <Countdown endDate={meme.endDate} />
            </Box>

            <Box sx={{ mt: 3, display: 'flex', gap: 2, justifyContent: { xs: 'center', md: 'flex-start' } }}>
              <Button
                component="a"
                href="#how-to-buy"
                variant="contained"
                size="large"
                sx={{
                  bgcolor: 'var(--mem-accent)',
                  color: 'var(--mem-bg)',
                  fontSize: 17,
                  px: 4,
                  '&:hover': { bgcolor: 'var(--mem-accent-dark)' },
                }}
              >
                Buy {meme.symbol}
              </Button>
              <Button
                component="a"
                href="#tokenomics"
                variant="outlined"
                size="large"
                sx={{
                  borderColor: 'var(--mem-purple)',
                  color: 'var(--mem-purple-light)',
                  fontSize: 17,
                  px: 4,
                }}
              >
                Tokenomics
              </Button>
            </Box>
          </Box>
        </Grid>

        <Grid item xs={12} md={6}>
          <Box sx={{ position: 'relative', display: 'flex', justifyContent: 'center' }}>
            <Box className="meme-hero-blob" sx={{ maxWidth: 420, mx: 'auto' }}>
              <Mascot mascotImage={meme.mascotImage} alt={`${meme.symbol} mascota`} size={380} float />
            </Box>

            {/* Floating info cards */}
            <Box
              className="meme-card meme-float"
              sx={{ position: 'absolute', top: '6%', left: { xs: '2%', md: '6%' }, px: 2, py: 1 }}
            >
              <Typography variant="body2" sx={{ fontWeight: 700, color: 'var(--mem-muted)' }}>
                Supply
              </Typography>
              <Typography sx={{ fontWeight: 900, fontSize: 18 }}>
                {formatCompact(meme.supply)} {meme.symbol}
              </Typography>
            </Box>

            <Box
              className="meme-card meme-float"
              sx={{
                position: 'absolute',
                bottom: '8%',
                right: { xs: '2%', md: '6%' },
                px: 2,
                py: 1,
                animationDelay: '0.8s',
              }}
            >
              <Typography variant="body2" sx={{ fontWeight: 700, color: 'var(--mem-muted)' }}>
                Herd
              </Typography>
              <Typography sx={{ fontWeight: 900, fontSize: 18 }}>
                {herdCount != null ? `${formatNumber(herdCount)} vacas` : '50 vacas'}
              </Typography>
            </Box>
          </Box>
        </Grid>
      </Grid>
    </Box>
  )
}