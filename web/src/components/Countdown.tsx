'use client'

import { useEffect, useState } from 'react'
import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'

type TimeLeft = { days: number; hours: number; minutes: number; seconds: number; expired: boolean }

function compute(targetISO: string | null): TimeLeft {
  if (!targetISO) return { days: 0, hours: 0, minutes: 0, seconds: 0, expired: true }
  const diff = new Date(targetISO).getTime() - Date.now()
  if (diff <= 0) return { days: 0, hours: 0, minutes: 0, seconds: 0, expired: true }
  return {
    days: Math.floor(diff / 86400000),
    hours: Math.floor((diff % 86400000) / 3600000),
    minutes: Math.floor((diff % 3600000) / 60000),
    seconds: Math.floor((diff % 60000) / 1000),
    expired: false,
  }
}

const pad = (n: number) => String(n).padStart(2, '0')

function Unit({ value, label }: { value: string; label: string }) {
  return (
    <Box
      sx={{
        bgcolor: 'var(--mem-surface)',
        border: '1px solid var(--mem-line)',
        borderRadius: 3,
        px: { xs: 2, sm: 3 },
        py: { xs: 1, sm: 1.5 },
        textAlign: 'center',
        minWidth: 72,
      }}
    >
      <Box sx={{ fontSize: { xs: 22, sm: 28 }, fontWeight: 900, color: 'var(--mem-ink)', lineHeight: 1 }}>
        {value}
      </Box>
      <Box sx={{ fontSize: 11, fontWeight: 700, color: 'var(--mem-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', mt: 0.5 }}>
        {label}
      </Box>
    </Box>
  )
}

export function Countdown({ endDate }: { endDate: string | null }) {
  const [left, setLeft] = useState<TimeLeft>(() => compute(endDate))

  useEffect(() => {
    setLeft(compute(endDate))
    if (!endDate) return
    const id = setInterval(() => setLeft(compute(endDate)), 1000)
    return () => clearInterval(id)
  }, [endDate])

  return (
    <Stack
      direction="row"
      spacing={1.5}
      justifyContent="center"
      flexWrap="wrap"
      aria-label="Tiempo restante de la campaña"
    >
      {left.expired ? (
        <Unit value="00" label="Cerrada" />
      ) : (
        <>
          <Unit value={String(left.days)} label="días" />
          <Unit value={pad(left.hours)} label="horas" />
          <Unit value={pad(left.minutes)} label="min" />
          <Unit value={pad(left.seconds)} label="seg" />
        </>
      )}
    </Stack>
  )
}