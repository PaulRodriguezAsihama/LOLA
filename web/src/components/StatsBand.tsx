'use client'

import Box from '@mui/material/Box'
import Grid from '@mui/material/Grid'
import Typography from '@mui/material/Typography'
import type { MemeTokenSummary } from '@/lib/memeClient'
import { formatUsd, formatCompact, formatNumber, formatPercent, getCollateralPct } from '@/lib/format'

export function StatsBand({ meme }: { meme: MemeTokenSummary | null }) {
  if (!meme) return null

  const raisedUsd = meme.totalRaised / 10 ** 6
  const goalUsd = meme.fundingGoal ? meme.fundingGoal / 10 ** 6 : null
  const softUsd = meme.minFundingGoal ? meme.minFundingGoal / 10 ** 6 : null
  const vaultUsd = meme.totalCollateral / 10 ** 6
  const collateralPct = getCollateralPct(meme.totalCollateral, meme.fundingGoal)

  const stats: { label: string; value: string; hint?: string }[] = [
    {
      label: 'Raised',
      value: formatUsd(raisedUsd),
      hint: goalUsd !== null ? `meta ${formatUsd(goalUsd)}` : undefined,
    },
    { label: 'Holders', value: formatCompact(meme.holders), hint: 'wallets de inversión' },
    {
      label: 'Soft cap',
      value: softUsd !== null ? formatUsd(softUsd) : '—',
      hint: 'objetivo mínimo',
    },
    {
      label: 'Vault (USDT)',
      value: formatUsd(vaultUsd),
      hint: collateralPct !== null ? `${formatPercent(collateralPct)} de la meta depositado` : 'colateral confirmado',
    },
    {
      label: 'Duración',
      value: meme.durationDays ? `${meme.durationDays} días` : '—',
      hint: 'ventana de compra',
    },
  ]

  return (
    <Box
      component="section"
      id="stats"
      sx={{ scrollMarginTop: 96, px: { xs: 2, md: 0 }, pb: 4 }}
    >
      <Box
        className="meme-card"
        sx={{
          px: { xs: 3, md: 5 },
          py: { xs: 4, md: 5 },
          background: 'linear-gradient(145deg, var(--mem-surface), var(--mem-bg-soft))',
          borderColor: 'var(--mem-line)',
          borderRadius: 'var(--mem-radius-lg)',
        }}
      >
        <Grid container spacing={{ xs: 3, md: 2 }}>
          {stats.map((s) => (
            <Grid item xs={6} md={4} key={s.label}>
              <Box
                sx={{ textAlign: 'center', px: 1, position: 'relative' }}
              >
                <Typography variant="overline" sx={{ color: 'var(--mem-muted)', fontWeight: 800, letterSpacing: 1.2 }}>
                  {s.label}
                </Typography>
                <Typography sx={{ color: 'var(--mem-accent)', fontWeight: 800, fontSize: { xs: 24, md: 30 }, mt: 0.5 }}>
                  {s.value}
                </Typography>
                {s.hint ? (
                  <Typography variant="caption" sx={{ color: 'var(--mem-muted)', fontWeight: 600 }}>
                    {s.hint}
                  </Typography>
                ) : null}
              </Box>
            </Grid>
          ))}
        </Grid>

        <Box sx={{ mt: 4, textAlign: 'center' }}>
          <Typography variant="body2" sx={{ color: 'var(--mem-muted)', fontWeight: 500 }}>
            Supply total {formatNumber(meme.supply)} {meme.symbol} · precio implícito{' '}
            {meme.displayPrice ? `(${meme.displayPrice})` : ''}
          </Typography>
        </Box>
      </Box>
    </Box>
  )
}