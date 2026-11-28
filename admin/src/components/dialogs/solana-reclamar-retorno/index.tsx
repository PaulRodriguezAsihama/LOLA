'use client'

import { PublicKey } from '@solana/web3.js'

import { useState } from 'react'
import Grid from '@mui/material/Grid'
import Dialog from '@mui/material/Dialog'
import Button from '@mui/material/Button'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogContentText from '@mui/material/DialogContentText'
import DialogActions from '@mui/material/DialogActions'
import Typography from '@mui/material/Typography'
import CircularProgress from '@mui/material/CircularProgress'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Divider from '@mui/material/Divider'
import Chip from '@mui/material/Chip'
import SolanaWalletConnector from '@/components/shared/SolanaWalletConnector'
import { useClaimReturnMutation } from '@/peticiones/solanaInvestments'
import type { SolanaInvestment } from '@/types/solana-types'

function sameSolanaWallet(left: string, right: string): boolean {
  if (!left || !right || left !== right) return false
  try {
    return new PublicKey(left).toBase58() === left
  } catch {
    return false
  }
}

type ClaimReturnDialogProps = {
  open: boolean
  setOpen: (open: boolean) => void
  investment: SolanaInvestment
  campaignName?: string
}

const statusLabels: Record<string, string> = {
  pending: 'Pendiente',
  confirmed: 'Confirmada',
  claimed: 'Reclamada',
  refunded: 'Reembolsada',
}

const statusColors: Record<string, 'warning' | 'success' | 'info' | 'default'> = {
  pending: 'warning',
  confirmed: 'success',
  claimed: 'info',
  refunded: 'default',
}

const ClaimReturnDialog = ({ open, setOpen, investment, campaignName }: ClaimReturnDialogProps) => {
  const [walletAddress, setWalletAddress] = useState<string>('')
  const { mutate: claimReturn, isLoading: isClaiming } = useClaimReturnMutation()

  const handleClose = () => {
    if (!isClaiming) {
      setOpen(false)
    }
  }

  const handleWalletChange = (address: string) => {
    setWalletAddress(address)
  }

  const handleClaim = () => {
    if (!isCorrectWallet) {
      return
    }

    claimReturn(
      {
        investmentId: investment.investmentId,
        data: {
          metadata: {
            claimedAt: new Date().toISOString(),
            claimedBy: walletAddress,
          },
        },
      },
      {
        onSuccess: () => {
          handleClose()
        },
        onError: () => {
          // Error handled by the mutation
        },
      }
    )
  }

  const isCorrectWallet = sameSolanaWallet(walletAddress, investment.investor)
  const canClaim = investment.status === 'confirmed' && !!investment.returns && Number(investment.returns) > 0

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      maxWidth='sm'
      fullWidth
    >
      <DialogTitle>Reclamar Retorno de Inversión</DialogTitle>
      <DialogContent>
        <Grid container spacing={4}>
          <Grid item xs={12}>
            <DialogContentText>
              Reclama el retorno de tu inversión en {campaignName || 'la campaña'}.
              Debes conectar la misma wallet que usaste para invertir.
            </DialogContentText>
          </Grid>

          <Grid item xs={12}>
            <Divider />
          </Grid>

          {/* Investment Summary */}
          <Grid item xs={6}>
            <Typography variant='body2' color='text.secondary'>
              Monto Invertido
            </Typography>
            <Typography variant='body1' fontWeight='bold'>
              ${Number(investment.amount).toLocaleString()} USDT
            </Typography>
          </Grid>
          <Grid item xs={6}>
            <Typography variant='body2' color='text.secondary'>
              Estado
            </Typography>
            <Chip
              label={statusLabels[investment.status] || investment.status}
              color={statusColors[investment.status] || 'default'}
              size='small'
            />
          </Grid>

          {investment.returns != null && (
            <Grid item xs={6}>
              <Typography variant='body2' color='text.secondary'>
                Retorno Calculado
              </Typography>
              <Typography variant='body1' fontWeight='bold' color='success.main'>
                ${Number(investment.returns).toLocaleString()} USDT
              </Typography>
            </Grid>
          )}

          <Grid item xs={12}>
            <Divider />
          </Grid>

          {/* Wallet Connection */}
          <Grid item xs={12}>
            <Typography variant='subtitle2' sx={{ mb: 2 }}>
              Wallet Solana
            </Typography>
            <SolanaWalletConnector
              onConnect={handleWalletChange}
              onDisconnect={() => setWalletAddress('')}
            />
            {!walletAddress && (
              <Typography variant='caption' color='text.secondary' sx={{ mt: 1, display: 'block' }}>
                Conecta tu wallet Phantom para reclamar el retorno.
              </Typography>
            )}
          </Grid>

          {/* Validation Messages */}
          {walletAddress && !isCorrectWallet && (
            <Grid item xs={12}>
              <Alert severity='error'>
                Esta wallet no coincide con la billetera que usaste para invertir.
                Conecta la wallet: <strong>{investment.investor.slice(0, 6)}...{investment.investor.slice(-4)}</strong>
              </Alert>
            </Grid>
          )}

          {walletAddress && isCorrectWallet && !canClaim && (
            <Grid item xs={12}>
              <Alert severity='info'>
                {investment.status === 'claimed'
                  ? 'El retorno de esta inversión ya fue reclamado.'
                  : 'El retorno aún no está disponible. Espera a que la campaña calcule los retornos.'}
              </Alert>
            </Grid>
          )}

          {walletAddress && isCorrectWallet && canClaim && (
            <Grid item xs={12}>
              <Alert severity='success'>
                Puedes reclamar tu retorno de <strong>${Number(investment.returns).toLocaleString()} USDT</strong>.
              </Alert>
            </Grid>
          )}
        </Grid>
      </DialogContent>
      <DialogActions>
        <Box display='flex' gap={2} width='100%' justifyContent='flex-end'>
          <Button
            onClick={handleClose}
            disabled={isClaiming}
            variant='outlined'
          >
            Cancelar
          </Button>
          <Button
            onClick={handleClaim}
            variant='contained'
            color='success'
            disabled={!isCorrectWallet || !canClaim || isClaiming}
            startIcon={isClaiming ? <CircularProgress size={18} color='inherit' /> : <i className='tabler-coin' />}
          >
            {isClaiming ? 'Reclamando...' : 'Reclamar Retorno'}
          </Button>
        </Box>
      </DialogActions>
    </Dialog>
  )
}

export default ClaimReturnDialog
