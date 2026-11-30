'use client'

import Box from '@mui/material/Box'
import Grid from '@mui/material/Grid'
import Typography from '@mui/material/Typography'
import type { MemeTokenSummary } from '@/lib/memeClient'
import { formatUsd, formatCompact, formatNumber, formatPercent, getCollateralPct } from '@/lib/format'

export function Tokenomics({ meme }: { meme: MemeTokenSummary | null }) {
  if (!meme) return null

  const goalUsd = meme.fundingGoal ? meme.fundingGoal / 10 ** 6 : null
  const softUsd = meme.minFundingGoal ? meme.minFundingGoal / 10 ** 6 : null
  const vaultUsd = meme.totalCollateral / 10 ** 6
  const collateralPct = getCollateralPct(meme.totalCollateral, meme.fundingGoal)
  const herdCount = typeof meme.herd?.count === 'number' ? meme.herd.count : 50
  const herdPrice =
    typeof meme.herd?.avgPriceUsd === 'number' ? meme.herd.avgPriceUsd : 1200

  const cards: { icon: string; title: string; value: string; desc: string }[] = [
    {
      icon: '🪙',
      title: 'Total Supply',
      value: `${formatCompact(meme.supply)} ${meme.symbol}`,
      desc: `${formatNumber(meme.supply)} tokens, 100% en venta durante la campaña.`,
    },
    {
      icon: '🎯',
      title: 'Soft cap / Meta',
      value: `${softUsd !== null ? formatUsd(softUsd) : '—'} / ${goalUsd !== null ? formatUsd(goalUsd) : '—'}`,
      desc: 'Si no se alcanza el soft cap, los fondos son devolubles.',
    },
    {
      icon: '🏦',
      title: 'Vault colateral',
      value: `${formatUsd(vaultUsd)} USDT`,
      desc: collateralPct !== null
        ? `${formatPercent(collateralPct)} de la meta confirmado como colateral on-chain.`
        : 'Colateral on-chain confirmado; porcentaje no disponible sin una meta válida.',
    },
    {
      icon: '🐄',
      title: 'Herd backing',
      value: `${formatNumber(herdCount)} vacas`,
      desc: `Rebaño real valorado en ~${formatUsd(herdCount * herdPrice)} (${formatUsd(herdPrice)} c/u) como activo de respaldo.`,
    },
    {
      icon: '⏳',
      title: 'Duración',
      value: meme.durationDays ? `${meme.durationDays} días` : '—',
      desc: 'Ventana de compra desde el listado. Al cerrar, el token queda en manos de la comunidad.',
    },
    {
      icon: '📈',
      title: 'Precio de lanzamiento',
      value: meme.displayPrice ?? 'Precio fijo',
      desc: 'Precio implícito: ' + (meme.impliedPrice ? formatUsd(meme.impliedPrice / 10 ** 6) : 'verifica displayPrice'),
    },
  ]

  return (
    <Box
      component="section"
      id="tokenomics"
      sx={{ scrollMarginTop: 96, px: { xs: 2, md: 0 }, py: { xs: 6, md: 8 } }}
    >
      <Typography
        variant="h2"
        align="center"
        className="meme-section-title"
        sx={{ color: 'var(--mem-ink)', fontSize: { xs: 36, md: 48 }, mb: 2 }}
      >
        Tokenomics 🪙
      </Typography>
      <Typography variant="h6" align="center" sx={{ color: 'var(--mem-accent)', fontWeight: 600, mb: 6 }}>
        Una memecoin con respaldo real: vacas, vault y comunidad.
      </Typography>

      <Grid container spacing={3}>
        {cards.map((c) => (
          <Grid item xs={12} sm={6} md={4} key={c.title}>
            <Box className="meme-card" sx={{ p: 3, height: '100%', display: 'flex', flexDirection: 'column', gap: 1 }}>
              <Box sx={{ fontSize: 34 }}>{c.icon}</Box>
              <Typography variant="h6" sx={{ fontWeight: 800, color: 'var(--mem-ink)' }}>
                {c.title}
              </Typography>
              <Typography sx={{ fontWeight: 900, fontSize: 24 }}>{c.value}</Typography>
              <Typography variant="body2" sx={{ color: 'var(--mem-muted)', fontWeight: 600 }}>
                {c.desc}
              </Typography>
            </Box>
          </Grid>
        ))}
      </Grid>
    </Box>
  )
}