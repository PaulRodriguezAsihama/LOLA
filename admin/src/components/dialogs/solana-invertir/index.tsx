'use client'

import { useState } from 'react'
import Grid from '@mui/material/Grid'
import Dialog from '@mui/material/Dialog'
import Button from '@mui/material/Button'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogContentText from '@mui/material/DialogContentText'
import DialogActions from '@mui/material/DialogActions'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import CircularProgress from '@mui/material/CircularProgress'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Divider from '@mui/material/Divider'
import { toast } from 'react-toastify'
import SolanaWalletConnector from '@/components/shared/SolanaWalletConnector'
import { useSolanaWallet } from '@/contexts/SolanaWalletProvider'
import { useInvestInCampaignMutation } from '@/peticiones/solanaInvestments'
import { buildAndSendInvestTx } from '@/libs/invest-solana'
import type { SolanaCampaign } from '@/types/solana-types'

const USDT_MINT = process.env.NEXT_PUBLIC_USDT_TOKEN || 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB'

type InvestDialogProps = {
  open: boolean
  setOpen: (open: boolean) => void
  campaign: SolanaCampaign
}

const InvestDialog = ({ open, setOpen, campaign }: InvestDialogProps) => {
  const { publicKey, signTransaction } = useSolanaWallet()
  const [walletAddress, setWalletAddress] = useState<string>('')
  const [amount, setAmount] = useState<string>('')
  const [amountError, setAmountError] = useState<string>('')
  const [processing, setProcessing] = useState(false)
  const { mutate: invest, isLoading: isInvesting } = useInvestInCampaignMutation()

  const handleClose = () => {
    if (!processing && !isInvesting) {
      setOpen(false)
      setAmount('')
      setAmountError('')
    }
  }

  const handleWalletChange = (address: string) => {
    setWalletAddress(address)
  }

  const validateAmount = (value: string): boolean => {
    if (!value || parseFloat(value) <= 0) {
      setAmountError('El monto debe ser mayor a 0')
      return false
    }

    const numValue = parseFloat(value)
    if (numValue > Number(campaign.fundingGoal)) {
      setAmountError(`El monto no puede exceder la meta de financiamiento (${Number(campaign.fundingGoal).toLocaleString()} USDT)`)
      return false
    }

    setAmountError('')
    return true
  }

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setAmount(value)
    if (value) {
      validateAmount(value)
    } else {
      setAmountError('')
    }
  }

  const handleInvest = async () => {
    if (!walletAddress) {
      toast.error('Debe conectar su wallet Solana primero.')
      return
    }

    if (!validateAmount(amount)) {
      return
    }

    if (!signTransaction) {
      toast.error('Su wallet no soporta la firma de transacciones.')
      return
    }

    setProcessing(true)
    const amountNum = parseFloat(amount)

    try {
      // Step 1: Build + Sign + Submit the on-chain transaction
      const txSignature = await buildAndSendInvestTx(
        {
          campaignId: campaign.campaignId,
          investor: walletAddress,
          amount: amountNum,
          tokenMint: USDT_MINT,
        },
        signTransaction,
      )

      // Step 2: Record the investment in the backend with the txSignature
      invest(
        {
          campaignId: campaign.campaignId,
          investor: walletAddress,
          amount: amountNum,
          tokenMint: USDT_MINT,
          txSignature,
          metadata: {
            campaignName: campaign.name,
            investedAt: new Date().toISOString(),
          },
        },
        {
          onSuccess: () => {
            toast.success(
              `✅ Inversión de ${amountNum} USDT enviada a la blockchain. Tx: ${txSignature.slice(0, 8)}...`
            )
            handleClose()
          },
          onError: () => {
            // Error handled by the mutation
          },
        }
      )
    } catch (err: any) {
      const message = err?.message || 'Error al procesar la transacción on-chain'
      toast.error(message)
      console.error('[InvestDialog] Error:', err)
    } finally {
      setProcessing(false)
    }
  }

  const isWalletConnected = !!walletAddress
  const isFormValid = isWalletConnected && !!amount && !amountError
  const isBusy = processing || isInvesting

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      maxWidth='sm'
      fullWidth
    >
      <DialogTitle>Invertir en Campaña</DialogTitle>
      <DialogContent>
        <Grid container spacing={4}>
          <Grid item xs={12}>
            <DialogContentText>
              Vas a invertir en la campaña <strong>{campaign.name}</strong>.
              Conecta tu wallet Solana e indica el monto que deseas invertir en USDT.
            </DialogContentText>
          </Grid>

          <Grid item xs={12}>
            <Divider />
          </Grid>

          {/* Campaign Summary */}
          <Grid item xs={6}>
            <Typography variant='body2' color='text.secondary'>
              Meta de Financiamiento
            </Typography>
            <Typography variant='body1' fontWeight='bold'>
              ${Number(campaign.fundingGoal).toLocaleString()} USDT
            </Typography>
          </Grid>
          <Grid item xs={6}>
            <Typography variant='body2' color='text.secondary'>
              Estado
            </Typography>
            <Typography variant='body1' fontWeight='bold' color='primary.main'>
              Activa
            </Typography>
          </Grid>
          <Grid item xs={6}>
            <Typography variant='body2' color='text.secondary'>
              Inicio
            </Typography>
            <Typography variant='body2'>
              {new Date(campaign.startDate).toLocaleDateString()}
            </Typography>
          </Grid>
          <Grid item xs={6}>
            <Typography variant='body2' color='text.secondary'>
              Cierre
            </Typography>
            <Typography variant='body2'>
              {new Date(campaign.endDate).toLocaleDateString()}
            </Typography>
          </Grid>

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
                Conecta tu wallet Phantom para invertir.
              </Typography>
            )}
          </Grid>

          {/* Amount Input */}
          <Grid item xs={12}>
            <TextField
              fullWidth
              label='Monto a invertir (USDT)'
              type='number'
              value={amount}
              onChange={handleAmountChange}
              error={!!amountError}
              helperText={amountError || 'Ingresa el monto en USDT que deseas invertir'}
              disabled={!isWalletConnected || isBusy}
              inputProps={{ min: 0, step: 0.01 }}
            />
          </Grid>

          {!isWalletConnected && (
            <Grid item xs={12}>
              <Alert severity='info'>
                Conecta tu wallet para habilitar la inversión.
              </Alert>
            </Grid>
          )}

          {processing && (
            <Grid item xs={12}>
              <Alert severity='info' icon={<CircularProgress size={16} />}>
                Construyendo transacción, firma con Phantom y enviando a la blockchain...
              </Alert>
            </Grid>
          )}
        </Grid>
      </DialogContent>
      <DialogActions>
        <Box display='flex' gap={2} width='100%' justifyContent='flex-end'>
          <Button
            onClick={handleClose}
            disabled={isBusy}
            variant='outlined'
          >
            Cancelar
          </Button>
          <Button
            onClick={handleInvest}
            variant='contained'
            color='primary'
            disabled={!isFormValid || isBusy}
            startIcon={isBusy ? <CircularProgress size={18} color='inherit' /> : <i className='tabler-coin' />}
          >
            {processing ? 'Firmando...' : isInvesting ? 'Registrando...' : 'Invertir'}
          </Button>
        </Box>
      </DialogActions>
    </Dialog>
  )
}

export default InvestDialog
