'use client'

import { createTheme, responsiveFontSizes, type Theme } from '@mui/material/styles'

// PENGU-style palette (defaults for VACA / "vaca-crema" preset)
export const PALETTE = {
  cream: '#FFF8E7',
  creamSoft: '#FFF3D6',
  navy: '#0B2341',
  navySoft: '#16345F',
  sky: '#00B4D8',
  skyDark: '#0096B5',
  banana: '#FFC145',
  coral: '#FF7A59',
  green: '#6BA539',
  ink: '#16213F',
  muted: '#6B7490',
  line: '#F0E6CF',
}

let cached: Theme | null = null

export function getMemeTheme(): Theme {
  if (cached) return cached
  const fontFamily =
    ["'Baloo 2'", "'Nunito'", 'system-ui', 'sans-serif'].join(', ')
  const theme = createTheme({
    palette: {
      mode: 'light',
      primary: { main: PALETTE.navy, light: PALETTE.navySoft, dark: '#07182E', contrastText: PALETTE.cream },
      secondary: { main: PALETTE.sky, light: '#4CC2DC', dark: PALETTE.skyDark, contrastText: '#FFFFFF' },
      success: { main: PALETTE.green },
      warning: { main: PALETTE.banana },
      error: { main: PALETTE.coral },
      info: { main: PALETTE.sky },
      background: { default: PALETTE.cream, paper: '#FFFFFF' },
      text: { primary: PALETTE.ink, secondary: PALETTE.muted },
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
          },
        },
      },
      MuiCard: {
        styleOverrides: {
          root: {
            borderRadius: 24,
            boxShadow: '0 12px 40px rgba(11, 35, 65, 0.08)',
          },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: {
            borderRadius: 24,
          },
        },
      },
    },
  })
  cached = responsiveFontSizes(theme)
  return cached
}