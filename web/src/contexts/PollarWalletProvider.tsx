'use client'

import { createContext, useCallback, useContext, useMemo, type ReactNode } from 'react'
import { PollarProvider, usePollar } from '@pollar/react'
import { transactionErrorMessage } from '@pollar/core'
import type { TransactionInstruction } from '@solana/web3.js'
import '@pollar/react/styles.css'

/**
 * Pollar as an alternative to Phantom: the user signs in with email or Google
 * and gets a Solana wallet without installing anything.
 *
 * Optional: with NEXT_PUBLIC_POLLAR_API_KEY unset (a `pub_testnet_...` key from
 * dashboard.pollar.xyz) the provider is not mounted and the UI hides every
 * Pollar option, so the Phantom flow keeps working as before.
 */
const POLLAR_API_KEY = process.env.NEXT_PUBLIC_POLLAR_API_KEY?.trim() ?? ''

export type PollarProgramResult = {
  signature: string
  /** false when Pollar answered before the network confirmed it. */
  confirmed: boolean
}

export interface PollarWalletContextType {
  enabled: boolean
  isAuthenticated: boolean
  /** Solana address of the user's Pollar wallet; null until the wallet exists. */
  address: string | null
  login: () => void
  logout: () => void
  /** Pollar's balance modal (on devnet it links the SOL and Circle USDC faucets). */
  openBalance: () => void
  /**
   * Sends instructions of programs allowed in the Pollar dashboard
   * (Wallets > Solana programs) from the user's Pollar wallet. Pollar sets the
   * fee payer, compute budget and blockhash, asks the user to confirm, signs
   * and submits. Returns the transaction signature.
   */
  callProgram: (
    instructions: TransactionInstruction[],
    idempotencyKey?: string,
  ) => Promise<PollarProgramResult>
}

const notConfigured = async (): Promise<never> => {
  throw new Error('Pollar no está configurado en esta web (falta NEXT_PUBLIC_POLLAR_API_KEY).')
}

const DISABLED: PollarWalletContextType = {
  enabled: false,
  isAuthenticated: false,
  address: null,
  login: () => {},
  logout: () => {},
  openBalance: () => {},
  callProgram: notConfigured,
}

const PollarWalletContext = createContext<PollarWalletContextType>(DISABLED)

export const usePollarWallet = () => useContext(PollarWalletContext)

function PollarBridge({ children }: { children: ReactNode }) {
  const {
    isAuthenticated,
    verified,
    wallets,
    openLoginModal,
    logout,
    openWalletBalanceModal,
    getClient,
  } = usePollar()

  const address = wallets.find((w) => w.chain === 'SOLANA')?.address ?? null

  const callProgram = useCallback(
    async (instructions: TransactionInstruction[], idempotencyKey?: string) => {
      if (!verified) {
        throw new Error('Pollar todavía está verificando tu sesión. Intenta de nuevo en unos segundos.')
      }
      const outcome = await getClient().solana.callProgram(
        { instructions },
        idempotencyKey ? { idempotencyKey } : undefined,
      )
      switch (outcome.status) {
        case 'success':
          return { signature: outcome.hash, confirmed: true }
        case 'pending':
          return { signature: outcome.hash, confirmed: false }
        case 'cosign_pending':
          throw new Error('La transacción espera tu aprobación en el dispositivo.')
        default: {
          const text = transactionErrorMessage(outcome.code, outcome.details, 'es')
          throw new Error(outcome.code ? `${text} (${outcome.code})` : text)
        }
      }
    },
    [getClient, verified],
  )

  const value = useMemo<PollarWalletContextType>(
    () => ({
      enabled: true,
      isAuthenticated,
      address,
      login: openLoginModal,
      logout,
      openBalance: openWalletBalanceModal,
      callProgram,
    }),
    [isAuthenticated, address, openLoginModal, logout, openWalletBalanceModal, callProgram],
  )

  return <PollarWalletContext.Provider value={value}>{children}</PollarWalletContext.Provider>
}

export function PollarWalletProvider({ children }: { children: ReactNode }) {
  if (!POLLAR_API_KEY) return <>{children}</>
  return (
    <PollarProvider client={{ apiKey: POLLAR_API_KEY }} language="es">
      <PollarBridge>{children}</PollarBridge>
    </PollarProvider>
  )
}
