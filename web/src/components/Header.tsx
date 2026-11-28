'use client'

import { useState } from 'react'
import AppBar from '@mui/material/AppBar'
import Toolbar from '@mui/material/Toolbar'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import Drawer from '@mui/material/Drawer'
import List from '@mui/material/List'
import ListItem from '@mui/material/ListItem'
import ListItemButton from '@mui/material/ListItemButton'
import ListItemText from '@mui/material/ListItemText'
import MenuRoundedIcon from '@mui/icons-material/MenuRounded'
import Link from 'next/link'
import { useMemo } from 'react'
import { useWallet } from '@/hooks/useWallet'
import { shortAddress } from '@/lib/format'

const LINKS = [
  { label: 'How to Buy', href: '#how-to-buy' },
  { label: 'Stats', href: '#stats' },
  { label: 'Tokenomics', href: '#tokenomics' },
]

export function Header({ symbol, showNav = true }: { symbol: string; showNav?: boolean }) {
  const { isConnected, address, connectWallet, disconnectWallet } = useWallet()
  const [connecting, setConnecting] = useState(false)
  const [open, setOpen] = useState(false)

  const shortAddr = useMemo(
    () => (isConnected && address ? shortAddress(address) : null),
    [isConnected, address],
  )

  const handleConnect = async () => {
    setConnecting(true)
    try {
      await connectWallet()
    } catch (err) {
      // The provider opens phantom.app when not installed / throws on reject.
      console.error('[MemeHeader] connect failed:', err)
    } finally {
      setConnecting(false)
    }
  }

  const walletButton = isConnected ? (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1,
        bgcolor: 'rgba(255,255,255,0.95)',
        border: '1.5px solid var(--mem-line)',
        px: 1.5,
        py: 0.75,
        borderRadius: 999,
      }}
    >
      <span className="meme-pulse-dot" />
      <Button
        size="small"
        sx={{ color: 'var(--mem-ink)', fontWeight: 700, minWidth: 0 }}
        title="Desconectar"
        onClick={disconnectWallet}
      >
        {shortAddr}
      </Button>
    </Box>
  ) : (
    <Button
      variant="contained"
      color="primary"
      size="medium"
      disabled={connecting}
      onClick={handleConnect}
      sx={{
        background: 'var(--mem-primary)',
        color: 'var(--mem-bg)',
        '&:hover': { background: 'var(--mem-ink)' },
      }}
    >
      {connecting ? 'Conectando…' : 'Connect Wallet'}
    </Button>
  )

  return (
    <AppBar
      position="sticky"
      elevation={0}
      sx={{
        bgcolor: 'rgba(255, 248, 231, 0.85)',
        backdropFilter: 'blur(12px)',
        borderBottom: '1.5px solid var(--mem-line)',
        color: 'var(--mem-ink)',
      }}
    >
      <Toolbar sx={{ maxWidth: 1180, width: '100%', mx: 'auto', gap: 2, minHeight: 72 }}>
        <Link
          href="/"
          style={{ display: 'flex', alignItems: 'center', gap: 8, textDecoration: 'none' }}
        >
          <Box
            sx={{
              width: 38,
              height: 38,
              borderRadius: '50%',
              background: 'var(--mem-primary)',
              color: 'var(--mem-bg)',
              display: 'grid',
              placeItems: 'center',
              fontWeight: 900,
              fontSize: 22,
            }}
          >
            🐮
          </Box>
          <Box component="span" sx={{ fontWeight: 800, fontSize: 22, color: 'var(--mem-ink)' }}>
            {symbol}
          </Box>
        </Link>

        <Box sx={{ flex: 1 }} />

        {showNav && (
          <Box sx={{ display: { xs: 'none', md: 'flex' }, gap: 1 }}>
            {LINKS.map((l) => (
              <Button key={l.href} href={l.href} color="inherit" sx={{ fontWeight: 700 }}>
                {l.label}
              </Button>
            ))}
          </Box>
        )}

        <Box sx={{ display: { xs: 'none', sm: 'block' } }}>{walletButton}</Box>

        <IconButton
          sx={{ display: { sm: 'none' } }}
          aria-label="menu"
          onClick={() => setOpen(true)}
        >
          <MenuRoundedIcon />
        </IconButton>
      </Toolbar>

      <Drawer anchor="right" open={open} onClose={() => setOpen(false)}>
        <Box sx={{ width: 260, p: 2 }}>
          {showNav && (
            <List>
              {LINKS.map((l) => (
                <ListItem key={l.href} disablePadding>
                  <ListItemButton component="a" href={l.href} onClick={() => setOpen(false)}>
                    <ListItemText primary={l.label} primaryTypographyProps={{ fontWeight: 700 }} />
                  </ListItemButton>
                </ListItem>
              ))}
            </List>
          )}
          <Box sx={{ px: 2, pt: 1 }}>{walletButton}</Box>
        </Box>
      </Drawer>
    </AppBar>
  )
}