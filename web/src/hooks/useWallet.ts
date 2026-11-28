'use client'

import { useSolanaWallet } from '@/contexts/SolanaWalletProvider'

/**
 * Lightweight hook exposing just the fields the meme web needs:
 *  - address: connected wallet string (null if not connected)
 *  - isConnected: boolean
 *  - connectWallet: function to connect Phantom
 *  - disconnectWallet: function to disconnect
 */
export function useWallet() {
  const {
    connected: isConnected,
    publicKey: address,
    connect,
    disconnect,
  } = useSolanaWallet()

  return {
    address,
    isConnected,
    connectWallet: connect,
    disconnectWallet: disconnect,
  }
}