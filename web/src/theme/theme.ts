'use client'

import { createTheme, responsiveFontSizes, type Theme } from '@mui/material/styles'

export const PALETTE = {
  background: '#0F1015',
  surface: '#191629',
  surfaceSecondary: '#13161F',
  border: '#292638',
  text: '#F5F5F7',
  muted: '#9296A8',
  yellow: '#FFD43B',
  orange: '#FF9900',
  purple: '#7955FF',
  lightPurple: '#A18AFF',
  turquoise: '#45D6C5',
}

let cached: Theme | null = null

export function getMemeTheme(): Theme {
  if (cached) return cached
  const fontFamily = ['var(--font-montserrat)', 'sans-serif'].join(', ')
  const theme = createTheme({
    palette: {
      mode: 'dark',
      primary: { main: PALETTE.yellow, light: '#FFE274', dark: PALETTE.orange, contrastText: PALETTE.background },
      secondary: { main: PALETTE.purple, light: PALETTE.lightPurple, dark: '#5E3DE0', contrastText: PALETTE.text },
      success: { main: PALETTE.turquoise },
      warning: { main: PALETTE.yellow },
      error: { main: '#FF6B6B' },
      info: { main: PALETTE.lightPurple },
      background: { default: PALETTE.background, paper: PALETTE.surface },
      text: { primary: PALETTE.text, secondary: PALETTE.muted },
    },
    shape: { borderRadius: 16 },
    typography: {
      fontFamily,
      h1: { fontFamily, fontWeight: 800, letterSpacing: '-0.02em' },
      h2: { fontFamily, fontWeight: 800, letterSpacing: '-0.02em' },
      h3: { fontFamily, fontWeight: 800, letterSpacing: '-0.01em' },
      h4: { fontFamily, fontWeight: 800, letterSpacing: '-0.01em' },
      h5: { fontFamily, fontWeight: 700 },
      h6: { fontFamily, fontWeight: 700 },
      button: { textTransform: 'none', fontWeight: 700 },
    },
    components: {
      MuiButton: {
        styleOverrides: {
          root: {
            borderRadius: 999,
            paddingInline: 24,
            paddingBlock: 10,
            fontWeight: 700,
            letterSpacing: '0.025em',
          },
          contained: {
            color: PALETTE.background,
            '&:hover': { backgroundColor: PALETTE.orange },
            '&.Mui-disabled': { color: PALETTE.muted },
          },
          outlined: {
            borderColor: PALETTE.purple,
            color: PALETTE.lightPurple,
            '&:hover': { borderColor: PALETTE.lightPurple, backgroundColor: 'rgba(121, 85, 255, 0.08)' },
          },
        },
      },
      MuiCard: {
        styleOverrides: {
          root: {
            borderRadius: 20,
            border: `1px solid ${PALETTE.border}`,
            backgroundColor: PALETTE.surface,
            boxShadow: '0 18px 48px rgba(0, 0, 0, 0.24)',
          },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: {
            borderRadius: 20,
            backgroundColor: PALETTE.surface,
          },
        },
      },
      MuiCssBaseline: {
        styleOverrides: {
          body: { backgroundColor: PALETTE.background },
          a: { color: PALETTE.yellow },
        },
      },
    },
  })
  cached = responsiveFontSizes(theme)
  return cached
}