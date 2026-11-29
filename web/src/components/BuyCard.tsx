'use client'

import { useMemo, useState } from 'react'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import Alert from '@mui/material/Alert'
import CircularProgress from '@mui/material/CircularProgress'
import { Transaction } from '@solana/web3.js'
import { useWallet } from '@/hooks/useWallet'
import { useSolanaWallet } from '@/contexts/SolanaWalletProvider'
import { usePollarWallet } from '@/contexts/PollarWalletProvider'
import { memeClient, ApiError } from '@/lib/memeClient'
import type { MemeTokenSummary } from '@/lib/memeClient'
import { formatUsd } from '@/lib/format'

const stateMessages: Record<string, { severity: 'info' | 'warning' | 'error' | 'success'; message: string }> = {
  draft: {
    severity: 'info',
    message: 'La campaña está en borrador. El lanzamiento aún no ha comenzado.',
  },
  collateral_pending: {
    severity: 'warning',
    message: 'El colateral se ha depositado parcialmente. La campaña se activará pronto.',
  },
  active: {
    severity: 'info',
    message: 'La campaña está activa y aceptando inversiones.',
  },
  partial_success: {
    severity: 'warning',
    message: 'La campaña alcanzó la meta mínima. Ya no acepta nuevas inversiones.',
  },
  success: {
    severity: 'success',
    message: 'La campaña alcanzó su meta completa. Ya no acepta nuevas inversiones.',
  },
  settlement_pending: {
    severity: 'info',
    message: 'La campaña está en liquidación. Ya no acepta nuevas inversiones.',
  },
  settled: {
    severity: 'success',
    message: 'La campaña ha finalizado y se han distribuido los retornos.',
  },
  failed: {
    severity: 'error',
    message: 'La campaña no alcanzó su meta mínima. Los fondos pueden ser reclamados.',
  },
  cancelled: {
    severity: 'error',
    message: 'La campaña ha sido cancelada.',
  },
}

const PRESETS = [25, 50, 100, 250, 500]

function base64ToUint8Array(b64: string): Uint8Array {
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))
}

function newIdempotencyKey(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

export function BuyCard({
  meme,
  onInvested,
}: {
  meme: MemeTokenSummary | null
  onInvested: () => void
}) {
  const { isConnected, connectWallet, address, method } = useWallet()
  const { connecting, signTransaction, connection } = useSolanaWallet()
  const pollar = usePollarWallet()
  const [amountUsd, setAmountUsd] = useState<number>(100)
  const [busy, setBusy] = useState(false)
  const [stage, setStage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const buyable = useMemo(
    () => isConnected && !!meme?.campaignId && meme?.state === 'active',
    [isConnected, meme],
  )

  const stateInfo = useMemo(
    () => meme?.state ? stateMessages[meme.state] : { severity: 'info' as const, message: 'Estado de campaña desconocido' },
    [meme?.state]
  )

  const handleConnect = async () => {
    setError(null)
    try {
      await connectWallet()
    } catch (err: any) {
      setError(err?.message || 'No se pudo conectar la wallet.')
    }
  }

  /** Phantom: sign the backend-built transaction and broadcast it ourselves. */
  const sendWithPhantom = async (tx: Transaction): Promise<string> => {
    setStage('firmando con Phantom…')
    const signed = await signTransaction(tx)
    if (!signed) {
      throw new Error('Firma rechazada o no soportada por la wallet.')
    }

    setStage('enviando a la red Solana…')
    const signature = await connection.sendRawTransaction(signed.serialize(), {
      skipPreflight: false,
      maxRetries: 3,
    })
    await connection.confirmTransaction(signature, 'confirmed')
    return signature
  }

  /**
   * Pollar: send the same program instructions from the user's Pollar wallet.
   * Pollar compiles its own transaction (fee payer, compute budget, blockhash),
   * so only the instructions of the backend-built one are used.
   */
  const sendWithPollar = async (tx: Transaction): Promise<string> => {
    setStage('confirma y firma en Pollar…')
    const { signature, confirmed } = await pollar.callProgram(tx.instructions, newIdempotencyKey())
    if (!confirmed) {
      setStage('esperando confirmación de la red Solana…')
    }
    // The backend reads the tx with commitment "confirmed": make sure it is there.
    const status = await connection.confirmTransaction(signature, 'confirmed')
    if (status.value.err) {
      throw new Error('La transacción falló on-chain.')
    }
    return signature
  }

  const handleBuy = async () => {
    if (!meme || !address || !method) return
    setError(null)
    setSuccess(null)
    setBusy(true)
    try {
      setStage('construyendo transacción…')
      const { txData } = await memeClient.buildTx(meme.symbol, address, amountUsd)
      const tx = Transaction.from(base64ToUint8Array(txData))

      const signature = method === 'pollar' ? await sendWithPollar(tx) : await sendWithPhantom(tx)

      setStage('verificando on-chain…')
      await memeClient.invest({
        symbol: meme.symbol,
        investor: address,
        amountUsd,
        txSignature: signature,
      })

      setSuccess(`¡Compra registrada! Has invertido ${formatUsd(amountUsd)} en ${meme.symbol}.`)
      onInvested()
      setStage(null)
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message)
      } else {
        setError((err as Error)?.message || 'La transacción falló. Intenta de nuevo.')
      }
      setStage(null)
    } finally {
      setBusy(false)
    }
  }

  if (!meme) return null

  return (
    <Box
      className="meme-card"
      sx={{ p: { xs: 3, md: 4 }, mx: 'auto', maxWidth: 460 }}
    >
      <Typography variant="h5" sx={{ fontWeight: 900, mb: 0.5 }}>
        Buy {meme.symbol}
      </Typography>
      <Typography variant="body2" sx={{ color: 'var(--mem-muted)', mb: 3, fontWeight: 600 }}>
        {meme.displayPrice
          ? `Precio de lanzamiento: ${meme.displayPrice}`
          : 'Precio fijo durante toda la campaña'}
      </Typography>

      {!isConnected && pollar.isAuthenticated ? (
        <Alert severity="info" icon={<CircularProgress size={18} />} sx={{ borderRadius: 3 }}>
          Sesión iniciada con Pollar. Estamos creando tu billetera Solana…
        </Alert>
      ) : !isConnected ? (
        <>
          <Alert severity="info" sx={{ mb: 2, borderRadius: 3 }}>
            {pollar.enabled
              ? 'Conecta Phantom o entra con tu email para participar en la ronda de venta.'
              : 'Conecta tu wallet Phantom para participar en la ronda de venta.'}
          </Alert>
          <Button
            fullWidth
            variant="contained"
            size="large"
            disabled={connecting}
            onClick={handleConnect}
            startIcon={<span>🦊</span>}
            sx={{ bgcolor: 'var(--mem-primary)', color: 'var(--mem-bg)', py: 1.5, fontSize: 16 }}
          >
            {connecting ? 'Conectando…' : 'Connect Phantom'}
          </Button>
          {pollar.enabled && (
            <Button
              fullWidth
              variant="outlined"
              size="large"
              onClick={pollar.login}
              startIcon={<span>✉️</span>}
              sx={{ mt: 1.5, py: 1.5, fontSize: 16, borderColor: 'var(--mem-line)', color: 'var(--mem-ink)' }}
            >
              Entrar con email o Google
            </Button>
          )}
          <Typography variant="caption" sx={{ display: 'block', mt: 2, color: 'var(--mem-muted)', textAlign: 'center' }}>
            {pollar.enabled ? (
              <>Sin Phantom: Pollar te crea una billetera Solana con tu email, sin instalar nada.</>
            ) : (
              <>
                No tienes Phantom?{' '}
                <a href="https://phantom.app/" target="_blank" rel="noreferrer" style={{ fontWeight: 800 }}>
                  Descárgalo aquí →
                </a>
              </>
            )}
          </Typography>
        </>
      ) : !buyable ? (
        <Alert severity={stateInfo.severity} sx={{ borderRadius: 3 }}>
          {stateInfo.message}
          {meme?.state === 'active' && !meme?.collateralMint && (
            <Box mt={0.5}>Falta configurar el mint de colateral on-chain.</Box>
          )}
        </Alert>
      ) : (
        <>
          <Stack direction="row" spacing={1} sx={{ mb: 2, flexWrap: 'wrap' }}>
            {PRESETS.map((p: number) => (
              <Button
                key={p}
                size="small"
                variant={amountUsd === p ? 'contained' : 'outlined'}
                onClick={() => setAmountUsd(p)}
                sx={{
                  borderRadius: 99,
                  ...(amountUsd === p
                    ? { bgcolor: 'var(--mem-accent)', color: '#fff', '&:hover': { bgcolor: 'var(--mem-accent-dark)' } }
                    : { borderColor: 'var(--mem-line)', color: 'var(--mem-ink)' }),
                }}
              >
                ${p}
              </Button>
            ))}
          </Stack>

          <TextField
            fullWidth
            type="number"
            label="Monto en USD"
            value={amountUsd}
            onChange={(e) => setAmountUsd(Number(e.target.value) || 0)}
            inputProps={{ min: 1, step: 5 }}
            sx={{ mb: 2 }}
          />

          {error && (
            <Alert severity="error" sx={{ mb: 2, borderRadius: 3 }}>
              {error}
            </Alert>
          )}
          {success && (
            <Alert severity="success" sx={{ mb: 2, borderRadius: 3 }}>
              {success}
            </Alert>
          )}

          <Button
            fullWidth
            variant="contained"
            size="large"
            disabled={busy || amountUsd <= 0}
            onClick={handleBuy}
            startIcon={busy ? <CircularProgress size={18} color="inherit" /> : <span>🐮</span>}
            sx={{ py: 1.5, fontSize: 16, bgcolor: 'var(--mem-primary)', color: 'var(--mem-bg)' }}
          >
            {busy ? (stage ?? 'Procesando…') : `Invest ${formatUsd(amountUsd)}`}
          </Button>

          {method === 'pollar' && (
            <Button
              fullWidth
              size="small"
              onClick={pollar.openBalance}
              sx={{ mt: 1.5, color: 'var(--mem-ink)', fontWeight: 700 }}
            >
              Ver saldo de mi billetera Pollar
            </Button>
          )}

          <Typography variant="caption" sx={{ display: 'block', mt: 2, color: 'var(--mem-muted)', textAlign: 'center' }}>
            Inversión vía {method === 'pollar' ? 'Pollar' : 'Phantom'} · la TX se verifica on-chain · sin intercambio (AMM) en Fase 1.
          </Typography>
        </>
      )}
    </Box>
  )
}