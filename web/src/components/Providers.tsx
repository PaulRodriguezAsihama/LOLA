'use client'

import { QueryClient, QueryClientProvider } from 'react-query'
import { useMemo, type ReactNode } from 'react'
import { ThemeProvider as MuiThemeProvider } from '@mui/material/styles'
import CssBaseline from '@mui/material/CssBaseline'
import { AppRouterCacheProvider } from '@mui/material-nextjs/v14-appRouter'
import { SolanaWalletProvider } from '@/contexts/SolanaWalletProvider'
import { PollarWalletProvider } from '@/contexts/PollarWalletProvider'
import { getMemeTheme } from '@/theme/theme'

export function Providers({ children }: { children: ReactNode }) {
  const queryClient = useMemo(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { staleTime: 15_000, refetchOnWindowFocus: false, retry: 1 },
        },
      }),
    [],
  )
  const theme = useMemo(() => getMemeTheme(), [])

  return (
    <AppRouterCacheProvider options={{ enableCssLayer: true }}>
      <QueryClientProvider client={queryClient}>
        <MuiThemeProvider theme={theme}>
          <CssBaseline />
          <SolanaWalletProvider>
            <PollarWalletProvider>{children}</PollarWalletProvider>
          </SolanaWalletProvider>
        </MuiThemeProvider>
      </QueryClientProvider>
    </AppRouterCacheProvider>
  )
}