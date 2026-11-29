'use client'

import { useCallback } from 'react'
import { useSolanaWallet } from '@/contexts/SolanaWalletProvider'
import { usePollarWallet } from '@/contexts/PollarWalletProvider'

export type WalletMethod = 'phantom' | 'pollar'

/**
 * Lightweight hook exposing just the fields the meme web needs:
 *  - address: connected wallet string (null if not connected)
 *  - isConnected: boolean
 *  - method: which wallet is connected (Phantom wins if both are)
 *  - connectWallet: function to connect Phantom
 *  - disconnectWallet: disconnects Phantom, or signs out of Pollar
 */
export function useWallet() {
  const { publicKey, connect, disconnect } = useSolanaWallet()
  const pollar = usePollarWallet()

  const method: WalletMethod | null = publicKey ? 'phantom' : pollar.address ? 'pollar' : null
  const { logout: pollarLogout } = pollar

  const disconnectWallet = useCallback(() => {
    if (method === 'phantom') disconnect()
    else if (method === 'pollar') pollarLogout()
  }, [method, disconnect, pollarLogout])

  return {
    address: publicKey ?? pollar.address,
    isConnected: method !== null,
    method,
    connectWallet: connect,
    disconnectWallet,
  }
}
