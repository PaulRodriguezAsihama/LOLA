'use client'

import React, { useEffect, useState } from 'react'
import { Button, Chip, CircularProgress, Stack } from '@mui/material'
import { toast } from 'react-toastify'
import TextField from '@mui/material/TextField'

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

const shortAddress = (address: string) => `${address.slice(0, 6)}...${address.slice(-4)}`
const SOLANA_BASE58_REGEX = /^[1-9A-HJ-NP-Za-km-z]+$/

const isValidSolanaAddress = (address: string) => {
  const trimmed = address.trim()
  if (!trimmed) {
    return false
  }

  // Solana public keys are base58 and usually 32-44 chars when string-encoded.
  return SOLANA_BASE58_REGEX.test(trimmed) && trimmed.length >= 32 && trimmed.length <= 44
}

type SolanaWalletConnectorProps = {
  onConnect: (address: string) => void
  onDisconnect: () => void
  showManualAddress?: boolean
}

const SolanaWalletConnector: React.FC<SolanaWalletConnectorProps> = ({ onConnect, onDisconnect, showManualAddress = true }) => {
  const [isConnecting, setIsConnecting] = useState(false)
  const [walletAddress, setWalletAddress] = useState<string>('')
  const [hasProvider, setHasProvider] = useState<boolean | null>(null)
  const [manualAddress, setManualAddress] = useState<string>('')

  const getProvider = () => {
    if (typeof window === 'undefined') {
      return null
    }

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

  const openPhantomInstall = () => {
    if (typeof window !== 'undefined') {
      window.open('https://phantom.app/download', '_blank', 'noopener,noreferrer')
    }
  }

  const handleManualAddressConnect = () => {
    const address = manualAddress.trim()

    if (!address) {
      toast.error('Ingresa una direccion de wallet para continuar.')
      return
    }

    if (!isValidSolanaAddress(address)) {
      toast.error('La direccion no parece una wallet Solana valida (base58).')
      return
    }

    setWalletAddress(address)
    onConnect(address)
    toast.success('Direccion de wallet cargada correctamente.')
  }

  const handleConnectWallet = async () => {
    const provider = getProvider()

    if (!provider) {
      setHasProvider(false)
      toast.error('No se detecto Phantom. Instala o habilita la extension para continuar.')
      return
    }

    try {
      setHasProvider(true)
      setIsConnecting(true)

      const response = await provider.connect({ onlyIfTrusted: false })
      const connectedAddress = response?.publicKey?.toString()

      if (!connectedAddress) {
        toast.error('No se pudo obtener la direccion de la wallet conectada.')
        return
      }

      if (!isValidSolanaAddress(connectedAddress)) {
        toast.error('La wallet conectada devolvio una direccion invalida.')
        return
      }

      setWalletAddress(connectedAddress)
      onConnect(connectedAddress)
      toast.success('Wallet Solana conectada correctamente.')
    } catch (error) {
      console.error('Error al conectar la wallet Solana:', error)
      toast.error('No se pudo abrir la wallet. Revisa si la extension esta desbloqueada.')
    } finally {
      setIsConnecting(false)
    }
  }

  const handleDisconnectWallet = async () => {
    const provider = getProvider()

    if (!provider?.disconnect) {
      setWalletAddress('')
      onDisconnect()
      return
    }

    try {
      await provider.disconnect()
    } finally {
      setWalletAddress('')
      onDisconnect()
      toast.info('Wallet desconectada.')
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
          const address = response.publicKey.toString()
          setWalletAddress(address)
          onConnect(address)
        }
      } catch {
        // The wallet is not trusted yet or is not connected.
      }
    }

    const handleAccountChanged = (publicKey: { toString: () => string } | null) => {
      if (!publicKey) {
        setWalletAddress('')
        onDisconnect()
        return
      }

      const address = publicKey.toString()
      setWalletAddress(address)
      onConnect(address)
    }

    const handleDisconnect = () => {
      setWalletAddress('')
      onDisconnect()
    }

    void autoConnect()

    provider.on?.('accountChanged', handleAccountChanged)
    provider.on?.('disconnect', handleDisconnect)

    return () => {
      provider.removeListener?.('accountChanged', handleAccountChanged)
      provider.removeListener?.('disconnect', handleDisconnect)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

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
        {hasProvider === false ? (
          <Button variant='outlined' size='small' onClick={openPhantomInstall}>
            Instalar Phantom
          </Button>
        ) : null}
        {showManualAddress && (
          <>
            <TextField
              size='small'
              label='Direccion wallet'
              value={manualAddress}
              onChange={event => setManualAddress(event.target.value)}
              sx={{ minWidth: 260 }}
            />
            <Button variant='outlined' size='small' onClick={handleManualAddressConnect}>
              Usar direccion
            </Button>
          </>
        )}
      </Stack>
    )
  }

  return (
    <Stack direction='row' spacing={1} alignItems='center' justifyContent='center' flexWrap='wrap'>
      <Chip label={`Wallet conectada: ${shortAddress(walletAddress)}`} color='primary' size='medium' />
      <Button variant='outlined' size='small' onClick={handleDisconnectWallet}>
        Desconectar
      </Button>
    </Stack>
  )
}

export default SolanaWalletConnector
