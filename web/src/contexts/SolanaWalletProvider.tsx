'use client'

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { Connection, LAMPORTS_PER_SOL, PublicKey, Transaction } from '@solana/web3.js'

export interface SolanaWalletState {
  connected: boolean
  publicKey: string | null
  connecting: boolean
}

export interface SolanaWalletContextType extends SolanaWalletState {
  connection: Connection
  connect: () => Promise<string | null>
  disconnect: () => void
  signMessage: (message: string) => Promise<Uint8Array | null>
  signTransaction: (tx: Transaction) => Promise<Transaction | null>
  sendTransaction: (tx: Transaction) => Promise<string | null>
  getBalance: () => Promise<number | null>
}

const SolanaWalletContext = createContext<SolanaWalletContextType>({
  connected: false,
  publicKey: null,
  connecting: false,
  connection: new Connection('https://api.devnet.solana.com', 'confirmed'),
  connect: async () => null,
  disconnect: () => {},
  signMessage: async () => null,
  signTransaction: async () => null,
  sendTransaction: async () => null,
  getBalance: async () => null,
})

export const useSolanaWallet = () => useContext(SolanaWalletContext)

const DEFAULT_RPC = 'https://api.devnet.solana.com'

export function SolanaWalletProvider({ children }: { children: ReactNode }) {
  const [publicKey, setPublicKey] = useState<string | null>(null)
  const [connecting, setConnecting] = useState(false)

  // RPC connection (default to devnet)
  const connection = useMemo(
    () =>
      new Connection(process.env.NEXT_PUBLIC_SOLANA_RPC_URL || DEFAULT_RPC, 'confirmed'),
    [],
  )

  /** Detect if any Solana wallet is installed */
  const getProvider = useCallback((): any | null => {
    if (typeof window === 'undefined') return null
    const anyWindow = window as any
    if ('solana' in anyWindow) {
      const provider: any = anyWindow.solana
      if (provider?.isPhantom) return provider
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
      if (pk) setPublicKey(pk)
      return pk ?? null
    } catch (err: any) {
      // User rejected the connection
      if (err?.code === 4001) throw new Error('Connection rejected')
      throw err
    } finally {
      setConnecting(false)
    }
  }, [getProvider])

  /** Disconnect wallet */
  const disconnect = useCallback(() => {
    const provider = getProvider()
    if (provider) provider.disconnect().catch(() => {})
    setPublicKey(null)
  }, [getProvider])

  /** Sign a message string with the connected wallet */
  const signMessage = useCallback(
    async (message: string): Promise<Uint8Array | null> => {
      const provider = getProvider()
      if (!provider) return null
      try {
        const signed = await provider.signMessage(new TextEncoder().encode(message), 'utf8')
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
        return await provider.signTransaction(tx)
      } catch (err) {
        console.error('[SolanaWallet] signTransaction failed:', err)
        return null
      }
    },
    [getProvider],
  )

  /** Sign + broadcast + confirm a transaction. Returns the signature or null. */
  const sendTransaction = useCallback(
    async (tx: Transaction): Promise<string | null> => {
      const signed = await signTransaction(tx)
      if (!signed) return null
      try {
        const signature = await connection.sendRawTransaction(signed.serialize(), {
          skipPreflight: false,
          maxRetries: 3,
        })
        await connection.confirmTransaction(signature, 'confirmed')
        return signature
      } catch (err) {
        console.error('[SolanaWallet] sendTransaction failed:', err)
        return null
      }
    },
    [signTransaction, connection],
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

  const value: SolanaWalletContextType = {
    connected: !!publicKey,
    publicKey,
    connecting,
    connection,
    connect,
    disconnect,
    signMessage,
    signTransaction,
    sendTransaction,
    getBalance,
  }

  return <SolanaWalletContext.Provider value={value}>{children}</SolanaWalletContext.Provider>
}