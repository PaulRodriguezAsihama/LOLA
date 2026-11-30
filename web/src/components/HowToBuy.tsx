'use client'

import Box from '@mui/material/Box'
import Grid from '@mui/material/Grid'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import { BuyCard } from '@/components/BuyCard'
import type { MemeTokenSummary } from '@/lib/memeClient'

const STEPS = [
  {
    num: '01',
    title: 'Install Phantom',
    desc: 'Descarga la wallet Phantom en tu navegador o móvil (Chrome / iOS / Android).',
  },
  {
    num: '02',
    title: 'Connect & Deposit',
    desc: 'Conecta Phantom a esta página y deposita USDT (SPL) para participar.',
  },
  {
    num: '03',
    title: 'Sign & Confirm',
    desc: 'Firma la transacción en Phantom. La TX se verifica on-chain y queda registrada.',
  },
]

export function HowToBuy({
  meme,
  onInvested,
}: {
  meme: MemeTokenSummary | null
  onInvested: () => void
}) {
  return (
    <Box
      component="section"
      id="how-to-buy"
      sx={{ scrollMarginTop: 96, px: { xs: 2, md: 0 }, py: { xs: 6, md: 8 } }}
    >
      <Typography
        variant="h2"
        align="center"
        className="meme-section-title"
        sx={{ color: 'var(--mem-ink)', fontSize: { xs: 36, md: 48 }, mb: 6 }}
      >
        How to Buy 🐮
      </Typography>

      <Grid container spacing={4} alignItems="stretch">
        <Grid item xs={12} md={5}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            {STEPS.map((s) => (
              <Box key={s.num} className="meme-card" sx={{ p: 3, display: 'flex', gap: 3, alignItems: 'flex-start' }}>
                <Box
                  sx={{
                    width: 48,
                    height: 48,
                    borderRadius: '50%',
                    background: 'var(--mem-purple)',
                    color: 'var(--mem-bg)',
                    display: 'grid',
                    placeItems: 'center',
                    fontWeight: 900,
                    fontSize: 18,
                    flexShrink: 0,
                  }}
                >
                  {s.num}
                </Box>
                <Box>
                  <Typography variant="h6" sx={{ fontWeight: 800, mb: 0.25 }}>
                    {s.title}
                  </Typography>
                  <Typography variant="body2" sx={{ color: 'var(--mem-muted)', fontWeight: 600 }}>
                    {s.desc}
                  </Typography>
                </Box>
              </Box>
            ))}
          </Box>
        </Grid>

        <Grid item xs={12} md={7}>
          <BuyCard meme={meme} onInvested={onInvested} />
        </Grid>
      </Grid>

      <Box sx={{ textAlign: 'center', mt: 6 }}>
        <Button
          href="https://phantom.app/"
          target="_blank"
          rel="noreferrer"
          variant="outlined"
          sx={{
            borderColor: 'var(--mem-purple)',
            color: 'var(--mem-purple-light)',
            borderRadius: 999,
            px: 5,
            py: 1.25,
            fontSize: 16,
            fontWeight: 700,
          }}
        >
          Get Phantom →
        </Button>
      </Box>
    </Box>
  )
}