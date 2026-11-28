'use client'

// React Imports
import { createContext, useContext, useMemo, useState, useCallback, type ReactNode } from 'react'

// Solana Imports
import { Connection, PublicKey, LAMPORTS_PER_SOL, Transaction } from '@solana/web3.js'

// Types
export interface SolanaWalletState {
  connected: boolean
  publicKey: string | null
  connecting: boolean
}

interface SolanaWalletContextType extends SolanaWalletState {
  connect: () => Promise<string | null>
  disconnect: () => void
  signMessage: (message: string) => Promise<Uint8Array | null>
  signTransaction: (tx: Transaction) => Promise<Transaction | null>
  getBalance: () => Promise<number | null>
}

const SolanaWalletContext = createContext<SolanaWalletContextType>({
  connected: false,
  publicKey: null,
  connecting: false,
  connect: async () => null,
  disconnect: () => {},
  signMessage: async () => null,
  signTransaction: async () => null,
  getBalance: async () => null,
})

export const useSolanaWallet = () => useContext(SolanaWalletContext)

// ---------------------------------------------------------------------------
// Provider
// ---------------------------------------------------------------------------
export function SolanaWalletProvider({ children }: { children: ReactNode }) {
  const [publicKey, setPublicKey] = useState<string | null>(null)
  const [connecting, setConnecting] = useState(false)

  // RPC connection (default to devnet)
  const connection = useMemo(
    () =>
      new Connection(
        process.env.NEXT_PUBLIC_SOLANA_RPC_URL || 'https://api.devnet.solana.com',
        'confirmed',
      ),
    [],
  )

  /** Detect if any Solana wallet is installed */
  const getProvider = useCallback((): any | null => {
    if (typeof window === 'undefined') return null
    if ('solana' in window) {
      const anyWindow: any = window
      const provider = anyWindow.solana
      if (provider?.isPhantom) return provider
      // Add other wallets as needed – most inject window.solana
      return provider
    }
    return null
  }, [])

  /** Connect wallet — returns the connected publicKey string or null */
  const connect = useCallback(async (): Promise<string | null> => {
    const provider = getProvider()
    if (!provider) {
      window.open('https://phantom.app/', '_blank')
      throw new Error('No Solana wallet found. Please install Phantom or Backpack.')
    }

    setConnecting(true)
    try {
      const resp = await provider.connect()
      const pk = resp.publicKey?.toString() ?? provider.publicKey?.toString()
      if (pk) {
        setPublicKey(pk)
      }
      return pk ?? null
    } catch (err: any) {
      // User rejected the connection
      if (err?.code === 4001) {
        throw new Error('Connection rejected')
      }
      throw err
    } finally {
      setConnecting(false)
    }
  }, [getProvider])

  /** Disconnect wallet */
  const disconnect = useCallback(() => {
    const provider = getProvider()
    if (provider) {
      provider.disconnect().catch(() => {})
    }
    setPublicKey(null)
  }, [getProvider])

  /** Sign a message string with the connected wallet */
  const signMessage = useCallback(
    async (message: string): Promise<Uint8Array | null> => {
      const provider = getProvider()
      if (!provider) return null

      const encodedMessage = new TextEncoder().encode(message)

      try {
        const signed = await provider.signMessage(encodedMessage, 'utf8')
        // Phantom returns { signature: Uint8Array } for signMessage
        return signed.signature ?? signed
      } catch {
        return null
      }
    },
    [getProvider],
  )

  /** Sign a Transaction with the connected wallet (Phantom signTransaction) */
  const signTransaction = useCallback(
    async (tx: Transaction): Promise<Transaction | null> => {
      const provider = getProvider()
      if (!provider || !provider.signTransaction) {
        console.error('[SolanaWallet] Wallet does not support signTransaction')
        return null
      }
      try {
        // Phantom's signTransaction takes a Transaction and returns the signed tx
        const signed = await provider.signTransaction(tx)
        return signed
      } catch (err) {
        console.error('[SolanaWallet] signTransaction failed:', err)
        return null
      }
    },
    [getProvider],
  )

  /** Get SOL balance of the connected wallet */
  const getBalance = useCallback(async (): Promise<number | null> => {
    if (!publicKey) return null
    try {
      const pk = new PublicKey(publicKey)
      const lamports = await connection.getBalance(pk)
      return lamports / LAMPORTS_PER_SOL
    } catch {
      return null
    }
  }, [publicKey, connection])

  // -----------------------------------------------------------------------
  // Listen for account / disconnect events from the wallet
  // -----------------------------------------------------------------------
  // Note: event listeners are set up in a useEffect inside components that
  // use this provider, or can be expanded here.

  const value: SolanaWalletContextType = {
    connected: !!publicKey,
    publicKey,
    connecting,
    connect,
    disconnect,
    signMessage,
    signTransaction,
    getBalance,
  }

  return <SolanaWalletContext.Provider value={value}>{children}</SolanaWalletContext.Provider>
}
