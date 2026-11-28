'use client'

import React, { useEffect, useState } from 'react'
import { Button, Chip, CircularProgress, Stack } from '@mui/material'
import { toast } from 'react-toastify'

declare global {
  interface Window {
    phantom?: {
      solana?: {
        isPhantom?: boolean
        isConnected?: boolean
        publicKey?: {
          toString: () => string
        }
        connect: (options?: { onlyIfTrusted?: boolean }) => Promise<{
          publicKey: {
            toString: () => string
          }
        }>
        disconnect?: () => Promise<void>
        on?: (event: string, handler: (...args: any[]) => void) => void
        removeListener?: (event: string, handler: (...args: any[]) => void) => void
      }
    }
    solana?: {
      isPhantom?: boolean
      isConnected?: boolean
      providers?: Array<{
        isPhantom?: boolean
        isConnected?: boolean
        publicKey?: {
          toString: () => string
        }
        connect: (options?: { onlyIfTrusted?: boolean }) => Promise<{
          publicKey: {
            toString: () => string
          }
        }>
        disconnect?: () => Promise<void>
        on?: (event: string, handler: (...args: any[]) => void) => void
        removeListener?: (event: string, handler: (...args: any[]) => void) => void
      }>
      publicKey?: {
        toString: () => string
      }
      connect: (options?: { onlyIfTrusted?: boolean }) => Promise<{
        publicKey: {
          toString: () => string
        }
      }>
      disconnect?: () => Promise<void>
      on?: (event: string, handler: (...args: any[]) => void) => void
      removeListener?: (event: string, handler: (...args: any[]) => void) => void
    }
  }
}

const OWNER_WALLET_ADDRESS =
  process.env.NEXT_PUBLIC_SOLANA_SIGNER_ADDRESS || '3wVG5fCZkPxtPuxHN1a7hM29fTAjXwmqwkPiQZA7ao8X'

const shortAddress = (address: string) => `${address.slice(0, 6)}...${address.slice(-4)}`

type ConnectWalletButtonProps = {
  onWalletChange?: (walletAddress: string) => void
}

const ConnectWalletButton: React.FC<ConnectWalletButtonProps> = ({ onWalletChange }) => {
  const [isConnecting, setIsConnecting] = useState(false)
  const [walletAddress, setWalletAddress] = useState<string>('')
  const [isAuthorized, setIsAuthorized] = useState<boolean | null>(null)
  const [hasProvider, setHasProvider] = useState<boolean | null>(null)

  const getProvider = () => {
    if (typeof window === 'undefined') {
      return null
    }

    // Phantom can be injected at window.phantom.solana or mixed into window.solana/providers.
    const phantomProvider = window.phantom?.solana
    if (phantomProvider) {
      return phantomProvider
    }

    if (window.solana?.isPhantom) {
      return window.solana
    }

    const phantomFromProviders = window.solana?.providers?.find(provider => provider?.isPhantom)
    if (phantomFromProviders) {
      return phantomFromProviders
    }

    return window.solana ?? null
  }

  const verifyWallet = (address: string, notify: boolean) => {
    const authorized = address === OWNER_WALLET_ADDRESS

    setWalletAddress(address)
    setIsAuthorized(authorized)
    onWalletChange?.(address)

    if (notify) {
      if (authorized) {
        toast.success('Billetera Solana conectada correctamente.')
      } else {
        toast.error('Debe conectar la billetera Solana autorizada.')
      }
    }

    return authorized
  }

  const handleConnectWallet = async () => {
    const provider = getProvider()

    if (!provider) {
      setHasProvider(false)
      toast.error('No se detectó una wallet Solana en el navegador.')
      return
    }

    try {
      setHasProvider(true)
      setIsConnecting(true)

      const response = await provider.connect()
      const connectedAddress = response.publicKey.toString()
      verifyWallet(connectedAddress, true)
    } catch (error) {
      console.error('Error al conectar la wallet Solana:', error)
      toast.error('Error al conectar la wallet Solana.')
    } finally {
      setIsConnecting(false)
    }
  }

  const handleDisconnectWallet = async () => {
    const provider = getProvider()

    if (!provider?.disconnect) {
      setWalletAddress('')
      setIsAuthorized(null)
      onWalletChange?.('')
      return
    }

    try {
      await provider.disconnect()
    } finally {
      setWalletAddress('')
      setIsAuthorized(null)
      onWalletChange?.('')
    }
  }

  useEffect(() => {
    const provider = getProvider()

    if (!provider) {
      setHasProvider(false)
      return
    }

    setHasProvider(true)

    const autoConnect = async () => {
      try {
        const response = await provider.connect({ onlyIfTrusted: true })
        if (response?.publicKey) {
          verifyWallet(response.publicKey.toString(), false)
        }
      } catch {
        // The wallet is not trusted yet or is not connected.
      }
    }

    const handleAccountChanged = (publicKey: { toString: () => string } | null) => {
      if (!publicKey) {
        setWalletAddress('')
        setIsAuthorized(null)
        onWalletChange?.('')
        return
      }

      verifyWallet(publicKey.toString(), false)
    }

    const handleDisconnect = () => {
      setWalletAddress('')
      setIsAuthorized(null)
      onWalletChange?.('')
    }

    void autoConnect()

    provider.on?.('accountChanged', handleAccountChanged)
    provider.on?.('disconnect', handleDisconnect)

    return () => {
      provider.removeListener?.('accountChanged', handleAccountChanged)
      provider.removeListener?.('disconnect', handleDisconnect)
    }
  }, [onWalletChange])

  if (!walletAddress) {
    return (
      <Stack direction='row' spacing={1} alignItems='center' justifyContent='center' flexWrap='wrap'>
        <Button
          variant='contained'
          disabled={isConnecting || hasProvider === false}
          onClick={handleConnectWallet}
          startIcon={isConnecting ? <CircularProgress size={20} color='inherit' /> : null}
        >
          {isConnecting ? 'Conectando...' : 'Conectar Wallet Solana'}
        </Button>
        {hasProvider === false ? <Chip label='Wallet Solana no detectada' color='warning' size='small' /> : null}
      </Stack>
    )
  }

  return (
    <Stack direction='row' spacing={1} alignItems='center' justifyContent='center' flexWrap='wrap'>
      <Chip label={`Solana: ${shortAddress(walletAddress)}`} color='primary' size='medium' />
      <Chip
        label={isAuthorized ? 'Wallet autorizada' : 'Wallet no autorizada'}
        color={isAuthorized ? 'success' : 'error'}
        size='medium'
      />
      <Button variant='outlined' size='small' onClick={handleDisconnectWallet}>
        Desconectar
      </Button>
    </Stack>
  )
}

export default ConnectWalletButton
