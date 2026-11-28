'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { jwtDecode } from 'jwt-decode'
import Grid from '@mui/material/Grid'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import CardHeader from '@mui/material/CardHeader'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import CircularProgress from '@mui/material/CircularProgress'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Divider from '@mui/material/Divider'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogContentText from '@mui/material/DialogContentText'
import DialogActions from '@mui/material/DialogActions'
import TextField from '@mui/material/TextField'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import Paper from '@mui/material/Paper'
import Cookies from 'js-cookie'
import { useSolanaCampaignQuery, useUpdateSolanaCampaignStateMutation } from '@/peticiones/solanaCampaigns'
import { useLaunchStatusQuery, useLaunchCampaignMutation, useSyncCampaignMutation } from '@/peticiones/solanaCampaigns'
import {
  useSolanaInvestmentsByCampaignQuery,
  useSolanaInvestmentTotalQuery,
  useCalculateReturnsMutation,
  useConfirmInvestmentMutation,
} from '@/peticiones/solanaInvestments'
import SolanaWalletConnector from '@/components/shared/SolanaWalletConnector'
import InvestDialog from '@/components/dialogs/solana-invertir'
import ClaimReturnDialog from '@/components/dialogs/solana-reclamar-retorno'
import type { SolanaCampaignState, SolanaInvestment } from '@/types/solana-types'
import type { LoginJWTResponse } from '@/types/types'
import '../../../../globals.css'

// Canonical campaign states (matching backend and on-chain program)
// Note: MUI Chip colors include 'info' as a valid color
const stateColors: Record<SolanaCampaignState, 'default' | 'primary' | 'success' | 'warning' | 'error' | 'info'> = {
  draft: 'default',
  collateral_pending: 'warning',
  active: 'primary',
  partial_success: 'info',
  success: 'success',
  settlement_pending: 'info',
  settled: 'success',
  failed: 'error',
  cancelled: 'error',
}

const stateLabels: Record<SolanaCampaignState, string> = {
  draft: 'Borrador',
  collateral_pending: 'Colateral Pendiente',
  active: 'Activa',
  partial_success: 'Éxito Parcial',
  success: 'Exitosa',
  settlement_pending: 'Liquidación Pendiente',
  settled: 'Liquidada',
  failed: 'Fallida',
  cancelled: 'Cancelada',
}

const stateDescriptions: Record<SolanaCampaignState, string> = {
  draft: 'La campaña ha sido creada pero aún no está activa. Debe depositar el colateral y luego activarla para comenzar a recibir inversiones.',
  collateral_pending: 'El colateral ha sido depositado (total o parcialmente). La campaña espera ser activada por la autoridad de operaciones.',
  active: 'La campaña está activa y aceptando inversiones del público.',
  partial_success: 'La campaña alcanzó la meta mínima pero no la meta completa. En proceso de liquidación.',
  success: 'La campaña alcanzó su meta de financiamiento completa. En proceso de liquidación.',
  settlement_pending: 'La campaña está en proceso de liquidación (distribución de retornos).',
  settled: 'La campaña ha sido liquidada completamente. Todos los retornos distribuidos.',
  failed: 'La campaña no alcanzó su meta mínima. Los fondos pueden ser reclamados por los inversores.',
  cancelled: 'La campaña ha sido cancelada.',
}

// Actions that directly change state via PATCH /state (only for non-orchestrated transitions)
const allowedActions: Record<SolanaCampaignState, { label: string; nextState: SolanaCampaignState; color: 'primary' | 'success' | 'warning' | 'error'; icon: string }[]> = {
  draft: [
    { label: 'Cancelar Campaña', nextState: 'cancelled', color: 'error', icon: 'tabler-x' },
  ],
  collateral_pending: [
    { label: 'Cancelar Campaña', nextState: 'cancelled', color: 'error', icon: 'tabler-x' },
  ],
  active: [
    { label: 'Cancelar Campaña', nextState: 'cancelled', color: 'error', icon: 'tabler-x' },
  ],
  partial_success: [
    { label: 'Cancelar Campaña', nextState: 'cancelled', color: 'error', icon: 'tabler-x' },
  ],
  success: [
    { label: 'Cancelar Campaña', nextState: 'cancelled', color: 'error', icon: 'tabler-x' },
  ],
  settlement_pending: [],
  settled: [],
  failed: [
    { label: 'Cancelar Campaña', nextState: 'cancelled', color: 'error', icon: 'tabler-x' },
  ],
  cancelled: [],
}

const SolanaCampaignDetailPage = () => {
  const pathname = usePathname()
  const segments = pathname.split('/')
  const campaignId = segments[3] || ''
  const { campaign, isLoading } = useSolanaCampaignQuery(campaignId)
  const { mutate: updateState, isLoading: isUpdating } = useUpdateSolanaCampaignStateMutation()
  const { investments, isLoading: isInvestmentsLoading } = useSolanaInvestmentsByCampaignQuery(campaignId)
  const { totalInvested, isLoading: isTotalLoading } = useSolanaInvestmentTotalQuery(campaignId)
  const { mutate: calculateReturns, isLoading: isCalculating } = useCalculateReturnsMutation()
  const { mutate: confirmInvestment, isLoading: isConfirmingInvestment } = useConfirmInvestmentMutation()

  // Launch service hooks
  const { data: launchStatus, refetch: refetchLaunchStatus, isLoading: isLaunchStatusLoading } = useLaunchStatusQuery(campaignId)
  const { mutate: launchCampaign, mutateAsync: launchCampaignAsync, isLoading: isLaunching } = useLaunchCampaignMutation()
  const { mutate: syncCampaign, mutateAsync: syncCampaignAsync, isLoading: isSyncing } = useSyncCampaignMutation()

  const [currentUser, setCurrentUser] = useState<LoginJWTResponse | null>(null)
  const [currentRole, setCurrentRole] = useState<string | null>(null)
  const [walletAddress, setWalletAddress] = useState('')
  const [isAuthorized, setIsAuthorized] = useState<boolean | null>(null)

  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean
    nextState: SolanaCampaignState | null
    label: string
  }>({ open: false, nextState: null, label: '' })

  const [launchConfirmOpen, setLaunchConfirmOpen] = useState(false)
  const [launchError, setLaunchError] = useState<string | null>(null)
  const [launchResult, setLaunchResult] = useState<any>(null)

  const [investDialogOpen, setInvestDialogOpen] = useState(false)
  const [claimDialogOpen, setClaimDialogOpen] = useState(false)
  const [selectedInvestment, setSelectedInvestment] = useState<SolanaInvestment | null>(null)
  const [confirmInvestmentDialog, setConfirmInvestmentDialog] = useState<{
    open: boolean
    investment: SolanaInvestment | null
    txSignature: string
  }>({
    open: false,
    investment: null,
    txSignature: '',
  })

  useEffect(() => {
    const cookies = Cookies.get('AUTH_CRED')
    if (!cookies) {
      return
    }

    try {
      const token = JSON.parse(cookies)['token']
      const decoded: LoginJWTResponse = jwtDecode(token)
      setCurrentUser(decoded)
      const role = (decoded.role || decoded.type || '').toString().toUpperCase()
      setCurrentRole(role)
      setIsAuthorized(['USER', 'ADM', 'SUPER'].includes(role))
    } catch {
      setCurrentUser(null)
      setIsAuthorized(false)
    }
  }, [])

  const isInvestmentApprover = currentUser?.role === 'SUPER' || currentUser?.role === 'ADM'

  const handleOpenConfirm = (nextState: SolanaCampaignState, label: string) => {
    setConfirmDialog({ open: true, nextState, label })
  }

  const handleCloseConfirm = () => {
    setConfirmDialog({ open: false, nextState: null, label: '' })
  }

  const handleConfirmAction = () => {
    if (!confirmDialog.nextState) return

    updateState(
      { campaignId, state: confirmDialog.nextState },
      {
        onSuccess: () => {
          handleCloseConfirm()
        },
        onError: () => {
          handleCloseConfirm()
        },
      }
    )
  }

  const handleCalculateReturns = () => {
    calculateReturns(
      { campaignId },
      {
        onSuccess: () => {},
        onError: () => {},
      }
    )
  }

  const handleOpenClaim = (investment: SolanaInvestment) => {
    setSelectedInvestment(investment)
    setClaimDialogOpen(true)
  }

  const handleCloseClaim = () => {
    setClaimDialogOpen(false)
    setSelectedInvestment(null)
  }

  const handleOpenApproveInvestment = (investment: SolanaInvestment) => {
    setConfirmInvestmentDialog({
      open: true,
      investment,
      txSignature: investment.txSignature ?? '',
    })
  }

  const handleCloseApproveInvestment = () => {
    setConfirmInvestmentDialog({
      open: false,
      investment: null,
      txSignature: '',
    })
  }

  const handleSubmitApproveInvestment = () => {
    if (!confirmInvestmentDialog.investment || !confirmInvestmentDialog.txSignature.trim()) {
      return
    }

    confirmInvestment(
      {
        investmentId: confirmInvestmentDialog.investment.investmentId,
        data: {
          txSignature: confirmInvestmentDialog.txSignature.trim(),
          metadata: {
            confirmedAt: new Date().toISOString(),
            confirmedByRole: currentUser?.role,
          },
        },
      },
      {
        onSuccess: () => {
          handleCloseApproveInvestment()
        },
      }
    )
  }

  const handleLaunch = async () => {
    setLaunchError(null)
    setLaunchResult(null)
    try {
      const result = await launchCampaignAsync({ campaignId })
      setLaunchResult(result)
      if (result.success) {
        refetchLaunchStatus()
      } else {
        setLaunchError(result.errors.join(', '))
      }
    } catch (error: any) {
      const rawMsg = error?.response?.data?.error?.message || error?.message || 'Error al lanzar campaña'
      // Legacy campaigns created before the zero-collateral fix have no on-chain account.
      // Surface a clear, actionable message instead of a raw Anchor error.
      const isMissingOnChainAccount =
        /account (does )?not exist|AccountNotFound|not found on-chain|does not exist on chain/i.test(rawMsg)
      const msg = isMissingOnChainAccount
        ? 'La campaña no tiene cuenta on-chain (creada antes del soporte para colateral cero). Es necesario recrear la campaña o contactar a soporte.'
        : rawMsg
      setLaunchError(msg)
    }
  }

  const handleSync = async () => {
    try {
      const result = await syncCampaignAsync({ campaignId })
      if (result.success) {
        refetchLaunchStatus()
      } else {
        setLaunchError(result.error || 'Error al sincronizar')
      }
    } catch (error: any) {
      const msg = error?.response?.data?.error?.message || error?.message || 'Error al sincronizar'
      setLaunchError(msg)
    }
  }

  const pendingCount = investments.filter((inv: SolanaInvestment) => inv.status === 'pending').length
  const confirmedCount = investments.filter((inv: SolanaInvestment) => inv.status === 'confirmed').length
  const claimedCount = investments.filter((inv: SolanaInvestment) => inv.status === 'claimed').length

  if (isLoading) {
    return (
      <Box display='flex' justifyContent='center' p={8}>
        <CircularProgress />
      </Box>
    )
  }

  if (!campaign) {
    return (
      <Grid container spacing={6}>
        <Grid item xs={12}>
          <Alert severity='error'>
            Campaña no encontrada.{' '}
            <Link href='/dashboards/solana-campaigns'>Volver al listado</Link>
          </Alert>
        </Grid>
      </Grid>
    )
  }

  if (isAuthorized === false) {
    return (
      <Grid container spacing={6}>
        <Grid item xs={12}>
          <Alert severity='warning'>
            No tienes permisos para acceder a esta pagina. Debes iniciar sesion para ver la campana.{' '}
            <Link href='/login'>Iniciar sesion</Link>
          </Alert>
        </Grid>
      </Grid>
    )
  }

  if (isAuthorized === null) {
    return (
      <Box display='flex' justifyContent='center' p={8}>
        <CircularProgress />
      </Box>
    )
  }

  const state = campaign.state as SolanaCampaignState
  const actions = allowedActions[state] || []

  return (
    <Grid container spacing={6}>
      {/* Header */}
      <Grid item xs={12} display='flex' justifyContent='space-between' alignItems='center'>
        <Box display='flex' alignItems='center' gap={2}>
          <Link href="/dashboards/solana-campaigns">
            <Button variant='text' startIcon={<i className='tabler-arrow-left' />}>Volver</Button>
          </Link>
          <Typography variant='h4' fontWeight='bold'>
            {campaign.name}
          </Typography>
          <Chip
            label={stateLabels[state] || state}
            color={stateColors[state] || 'default'}
            size='medium'
          />
        </Box>
      </Grid>

      {/* Wallet Connection */}
      <Grid item xs={12} md={8}>
        <Card>
          <CardHeader title='Wallet Solana' />
          <CardContent>
            <SolanaWalletConnector
              onConnect={(addr) => setWalletAddress(addr)}
              onDisconnect={() => setWalletAddress('')}
            />
            <Alert severity='info' sx={{ mt: 2 }}>
              Si no tiene Phantom, puede ingresar manualmente la dirección de wallet en el campo "Direccion wallet" y presionar "Usar direccion".
            </Alert>
          </CardContent>
        </Card>
      </Grid>

      {/* Campaign Info */}
      <Grid item xs={12} md={8}>
        <Card>
          <CardHeader title='Información de la Campaña' />
          <CardContent>
            <Grid container spacing={3}>
              <Grid item xs={12}>
                <Typography variant='body2' color='text.secondary'>
                  Estado actual
                </Typography>
                <Typography variant='body1' sx={{ mt: 0.5 }}>
                  {stateDescriptions[state] || 'Estado desconocido'}
                </Typography>
              </Grid>

              <Grid item xs={12}>
                <Divider />
              </Grid>

              <Grid item xs={6} md={3}>
                <Typography variant='body2' color='text.secondary'>
                  Campaign ID
                </Typography>
                <Typography
                  variant='body2'
                  sx={{ fontFamily: 'monospace', mt: 0.5, wordBreak: 'break-all' }}
                >
                  {campaign.campaignId}
                </Typography>
              </Grid>
              <Grid item xs={6} md={3}>
                <Typography variant='body2' color='text.secondary'>
                  Project ID
                </Typography>
                <Typography
                  variant='body2'
                  sx={{ fontFamily: 'monospace', mt: 0.5, wordBreak: 'break-all' }}
                >
                  {campaign.projectId}
                </Typography>
              </Grid>
              <Grid item xs={6} md={3}>
                <Typography variant='body2' color='text.secondary'>
                  Template ID
                </Typography>
                <Typography variant='body2' sx={{ mt: 0.5 }}>
                  {campaign.templateId}
                </Typography>
              </Grid>
              <Grid item xs={6} md={3}>
                <Typography variant='body2' color='text.secondary'>
                  Platform ID
                </Typography>
                <Typography variant='body2' sx={{ mt: 0.5 }}>
                  {campaign.platformId}
                </Typography>
              </Grid>

              <Grid item xs={12}>
                <Divider />
              </Grid>

              <Grid item xs={6} md={3}>
                <Typography variant='body2' color='text.secondary'>
                  Meta de Financiamiento
                </Typography>
                <Typography variant='h6' sx={{ mt: 0.5 }}>
                  $${Number(campaign.fundingGoal).toLocaleString()} USDT
                </Typography>
              </Grid>
              <Grid item xs={6} md={3}>
                <Typography variant='body2' color='text.secondary'>
                  Meta Mínima
                </Typography>
                <Typography variant='h6' sx={{ mt: 0.5 }}>
                  {campaign.minFundingGoal
                    ? `$${Number(campaign.minFundingGoal).toLocaleString()} USDT`
                    : 'No definida'}
                </Typography>
              </Grid>
              <Grid item xs={6} md={3}>
                <Typography variant='body2' color='text.secondary'>
                  Fecha de Inicio
                </Typography>
                <Typography variant='body1' sx={{ mt: 0.5 }}>
                  {new Date(campaign.startDate).toLocaleString()}
                </Typography>
              </Grid>
              <Grid item xs={6} md={3}>
                <Typography variant='body2' color='text.secondary'>
                  Fecha de Fin
                </Typography>
                <Typography variant='body1' sx={{ mt: 0.5 }}>
                  {new Date(campaign.endDate).toLocaleString()}
                </Typography>
              </Grid>

              <Grid item xs={12}>
                <Divider />
              </Grid>

              <Grid item xs={6} md={4}>
                <Typography variant='body2' color='text.secondary'>
                  Campaign PDA
                </Typography>
                <Typography
                  variant='body2'
                  sx={{ fontFamily: 'monospace', mt: 0.5, wordBreak: 'break-all' }}
                >
                  {campaign.campaignPda}
                </Typography>
              </Grid>
              <Grid item xs={6} md={4}>
                <Typography variant='body2' color='text.secondary'>
                  Vault PDA
                </Typography>
                <Typography
                  variant='body2'
                  sx={{ fontFamily: 'monospace', mt: 0.5, wordBreak: 'break-all' }}
                >
                  {campaign.vaultPda}
                </Typography>
              </Grid>
              <Grid item xs={6} md={4}>
                <Typography variant='body2' color='text.secondary'>
                  Autoridad
                </Typography>
                <Typography
                  variant='body2'
                  sx={{ fontFamily: 'monospace', mt: 0.5, wordBreak: 'break-all' }}
                >
                  {campaign.authority}
                </Typography>
              </Grid>

              {campaign.description && (
                <>
                  <Grid item xs={12}>
                    <Divider />
                  </Grid>
                  <Grid item xs={12}>
                    <Typography variant='body2' color='text.secondary'>
                      Descripción
                    </Typography>
                    <Typography variant='body1' sx={{ mt: 0.5, whiteSpace: 'pre-wrap' }}>
                      {campaign.description}
                    </Typography>
                  </Grid>
                </>
              )}
            </Grid>
          </CardContent>
        </Card>
      </Grid>

      {/* Actions Panel */}
      <Grid item xs={12} md={4}>
        <Card>
          <CardHeader title='Acciones' />
          <CardContent>
            {/* Launch Panel - only for ADM/SUPER and when campaign is not terminal */}
            {currentRole && ['ADM', 'SUPER'].includes(currentRole) && (launchStatus || isLaunchStatusLoading) && (
              <LaunchPanel
                campaignId={campaignId}
                campaign={campaign}
                launchStatus={launchStatus}
                isLoading={isLaunchStatusLoading}
                isLaunching={isLaunching}
                isSyncing={isSyncing}
                onLaunch={handleLaunch}
                onSync={handleSync}
                launchResult={launchResult}
                launchError={launchError}
                refetchLaunchStatus={refetchLaunchStatus}
                setLaunchConfirmOpen={setLaunchConfirmOpen}
              />
            )}

            {/* Management actions (state changes) only for ADM/SUPER */}
            {currentRole && ['ADM', 'SUPER'].includes(currentRole) && (
              <>
                <Divider sx={{ my: 3 }} />
                <Typography variant='body2' color='text.secondary' sx={{ mb: 1 }}>
                  Cambios de estado directos (solo para estados terminales)
                </Typography>
                {actions.length === 0 ? (
                  <Typography variant='body2' color='text.secondary'>
                    No hay acciones disponibles para esta campaña en su estado actual.
                  </Typography>
                ) : (
                  <Box display='flex' flexDirection='column' gap={2}>
                    {actions.map((action) => (
                      <Button
                        key={action.nextState}
                        variant='contained'
                        color={action.color}
                        fullWidth
                        disabled={isUpdating}
                        startIcon={
                          isUpdating ? (
                            <CircularProgress size={18} color='inherit' />
                          ) : (
                            <i className={action.icon} />
                          )
                        }
                        onClick={() => handleOpenConfirm(action.nextState, action.label)}
                      >
                        {action.label}
                      </Button>
                    ))}
                  </Box>
                )}
                <Divider sx={{ my: 3 }} />
              </>
            )}

            {/* Invest Button - Only when campaign is active */}
            {state === 'active' && (
              <Button
                variant='contained'
                color='success'
                fullWidth
                startIcon={<i className='tabler-coin' />}
                onClick={() => setInvestDialogOpen(true)}
                sx={{ mb: 2 }}
              >
                Invertir en Campaña
              </Button>
            )}

            {/* Calculate Returns Button - Only when campaign is success/partial_success/settlement_pending/settled/failed */}
            {isInvestmentApprover && (state === 'success' || state === 'partial_success' || state === 'settlement_pending' || state === 'settled' || state === 'failed') && (
              <Button
                variant='contained'
                color='info'
                fullWidth
                disabled={isCalculating}
                startIcon={
                  isCalculating ? (
                    <CircularProgress size={18} color='inherit' />
                  ) : (
                    <i className='tabler-calculator' />
                  )
                }
                onClick={handleCalculateReturns}
                sx={{ mb: 2 }}
              >
                {isCalculating ? 'Calculando...' : 'Calcular Retornos'}
              </Button>
            )}

            {/* Investment Summary */}
            {!isTotalLoading && (
              <Box sx={{ mb: 2 }}>
                <Typography variant='body2' color='text.secondary' sx={{ mb: 0.5 }}>
                  Total Invertido
                </Typography>
                <Typography variant='h6' color='primary.main'>
                  ${Number(totalInvested).toLocaleString()} USDT
                </Typography>
                <Typography variant='caption' color='text.secondary'>
                  Meta: $${Number(campaign.fundingGoal).toLocaleString()} USDT
                </Typography>
                {Number(campaign.fundingGoal) > 0 && (
                  <Box
                    sx={{
                      mt: 1,
                      width: '100%',
                      height: 8,
                      bgcolor: 'grey.200',
                      borderRadius: 4,
                      overflow: 'hidden',
                    }}
                  >
                    <Box
                      sx={{
                        width: `${Math.min((Number(totalInvested) / Number(campaign.fundingGoal)) * 100, 100)}%`,
                        height: '100%',
                        bgcolor: Number(totalInvested) >= Number(campaign.fundingGoal) ? 'success.main' : 'primary.main',
                        borderRadius: 4,
                        transition: 'width 0.5s ease',
                      }}
                    />
                  </Box>
                )}
              </Box>
            )}

            {/* Investment Stats */}
            {!isInvestmentsLoading && investments.length > 0 && (
              <Box sx={{ mb: 2 }}>
                <Typography variant='body2' color='text.secondary' sx={{ mb: 1 }}>
                  Estadísticas de Inversión
                </Typography>
                <Box display='flex' gap={2} flexWrap='wrap'>
                  <Chip
                    label={`${investments.length} total`}
                    size='small'
                    variant='outlined'
                  />
                  {pendingCount > 0 && (
                    <Chip
                      label={`${pendingCount} pendientes`}
                      size='small'
                      color='warning'
                      variant='outlined'
                    />
                  )}
                  {confirmedCount > 0 && (
                    <Chip
                      label={`${confirmedCount} confirmadas`}
                      size='small'
                      color='success'
                      variant='outlined'
                    />
                  )}
                  {claimedCount > 0 && (
                    <Chip
                      label={`${claimedCount} reclamadas`}
                      size='small'
                      color='info'
                      variant='outlined'
                    />
                  )}
                </Box>
              </Box>
            )}

            <Divider sx={{ my: 3 }} />

            <Typography variant='body2' color='text.secondary' sx={{ mb: 1 }}>
              Registro
            </Typography>
            <Typography variant='caption' color='text.secondary' display='block'>
              Creada: {new Date(campaign.createdAt).toLocaleString()}
            </Typography>
            <Typography variant='caption' color='text.secondary' display='block'>
              Actualizada: {new Date(campaign.updatedAt).toLocaleString()}
            </Typography>
          </CardContent>
        </Card>
      </Grid>

      {/* Investments Section */}
      <Grid item xs={12}>
        <Card>
          <CardHeader
            title='Inversiones'
            action={
              !isInvestmentsLoading && (
                <Chip
                  label={`${investments.length} inversiones`}
                  color='primary'
                  variant='outlined'
                  size='small'
                />
              )
            }
          />
          <CardContent>
            {isInvestmentsLoading ? (
              <Box display='flex' justifyContent='center' p={4}>
                <CircularProgress />
              </Box>
            ) : investments.length === 0 ? (
              <Typography variant='body2' color='text.secondary'>
                {state === 'active'
                  ? 'No hay inversiones registradas aún. ¡Sé el primero en invertir!'
                  : 'No hay inversiones registradas para esta campaña.'}
              </Typography>
            ) : (
              <TableContainer component={Paper} variant='outlined'>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>#</TableCell>
                      <TableCell>Inversor</TableCell>
                      <TableCell align='right'>Monto (USDT)</TableCell>
                      <TableCell>Estado</TableCell>
                      <TableCell>Retorno</TableCell>
                      <TableCell>Fecha</TableCell>
                      <TableCell align='center'>Acción</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {investments.map((inv: SolanaInvestment, idx: number) => (
                      <TableRow key={inv.investmentId || inv.id}>
                        <TableCell>{idx + 1}</TableCell>
                        <TableCell>
                          <Typography
                            variant='body2'
                            sx={{ fontFamily: 'monospace', fontSize: '0.75rem' }}
                          >
                            {inv.investor.slice(0, 6)}...{inv.investor.slice(-4)}
                          </Typography>
                        </TableCell>
                        <TableCell align='right'>
                          <Typography fontWeight='bold'>
                            ${Number(inv.amount).toLocaleString()}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={
                              inv.status === 'pending'
                                ? 'Pendiente'
                                : inv.status === 'confirmed'
                                  ? 'Confirmada'
                                  : inv.status === 'claimed'
                                    ? 'Reclamada'
                                    : inv.status === 'refunded'
                                      ? 'Reembolsada'
                                      : inv.status
                            }
                            color={
                              inv.status === 'pending'
                                ? 'warning'
                                : inv.status === 'confirmed'
                                  ? 'success'
                                  : inv.status === 'claimed'
                                    ? 'info'
                                    : inv.status === 'refunded'
                                      ? 'default'
                                      : 'default'
                            }
                            size='small'
                          />
                        </TableCell>
                        <TableCell>
                          {inv.returns != null ? (
                            <Typography
                              fontWeight='bold'
                              color='success.main'
                            >
                              ${Number(inv.returns).toLocaleString()} USDT
                            </Typography>
                          ) : (
                            <Typography variant='body2' color='text.secondary'>
                              -
                            </Typography>
                          )}
                        </TableCell>
                        <TableCell>
                          <Typography variant='body2'>
                            {new Date(inv.createdAt).toLocaleDateString()}
                          </Typography>
                        </TableCell>
                        <TableCell align='center'>
                          {isInvestmentApprover && inv.status === 'pending' && (
                            <Button
                              size='small'
                              variant='outlined'
                              color='primary'
                              onClick={() => handleOpenApproveInvestment(inv)}
                              sx={{ mr: 1 }}
                            >
                              Aprobar
                            </Button>
                          )}
                          {inv.status === 'confirmed' &&
                            inv.returns != null &&
                            inv.returns > 0 && (
                              <Button
                                size='small'
                                variant='outlined'
                                color='success'
                                onClick={() => handleOpenClaim(inv)}
                              >
                                Reclamar
                              </Button>
                            )}
                          {inv.status === 'claimed' && (
                            <Chip label='Reclamado' size='small' color='info' variant='outlined' />
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </CardContent>
        </Card>
      </Grid>

      {/* Confirmation Dialog */}
      <Dialog open={confirmDialog.open} onClose={handleCloseConfirm}>
        <DialogTitle>Confirmar Acción</DialogTitle>
        <DialogContent>
          <DialogContentText>
            ¿Está seguro de que desea cambiar el estado de la campaña "{campaign.name}" a{' '}
            <strong>{confirmDialog.nextState ? stateLabels[confirmDialog.nextState] : ''}</strong>?
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseConfirm} disabled={isUpdating}>
            Cancelar
          </Button>
          <Button
            onClick={handleConfirmAction}
            variant='contained'
            color='primary'
            disabled={isUpdating}
            autoFocus
          >
            {isUpdating ? <CircularProgress size={20} color='inherit' /> : 'Confirmar'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Launch Confirmation Dialog */}
      <Dialog open={launchConfirmOpen} onClose={() => setLaunchConfirmOpen(false)} maxWidth='md' fullWidth>
        <DialogTitle>Confirmar Lanzamiento</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Se procederá a lanzar la campaña "{campaign.name}".
            {launchStatus?.collateral.remaining > 0 && (
              <> {' '}
                <strong>Se depositarán {formatAmount(launchStatus.collateral.remaining, launchStatus.collateral.decimals)} {launchStatus.collateral.mint.slice(0, 4)}...</strong> de colateral.
              </>
            )}
            <strong> La campaña se activará on-chain.</strong>
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setLaunchConfirmOpen(false)} disabled={isLaunching}>
            Cancelar
          </Button>
          <Button
            onClick={handleLaunch}
            variant='contained'
            color='primary'
            disabled={isLaunching}
            autoFocus
          >
            {isLaunching ? <CircularProgress size={20} color='inherit' /> : 'Confirmar Lanzamiento'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Launch Result Dialog */}
      {launchResult && (
        <Dialog open={!!launchResult} onClose={() => setLaunchResult(null)} maxWidth='lg' fullWidth>
          <DialogTitle>
            {launchResult.success ? 'Lanzamiento Exitoso' : 'Error en el Lanzamiento'}
          </DialogTitle>
          <DialogContent>
            <Box sx={{ width: '100%', maxHeight: 500, overflow: 'auto' }}>
              <Typography variant='body2' color='text.secondary' sx={{ mb: 1 }}>
                Estado previo DB: <strong>{launchResult.previousDbState}</strong>
              </Typography>
              <Typography variant='body2' color='text.secondary' sx={{ mb: 1 }}>
                Estado nuevo DB: <strong>{launchResult.newDbState}</strong>
              </Typography>
              <Typography variant='body2' color='text.secondary' sx={{ mb: 1 }}>
                Estado on-chain: <strong>{launchResult.onChainState}</strong>
              </Typography>
              {launchResult.steps.deposit && (
                <Box sx={{ mb: 2, p: 2, bgcolor: 'grey.100', borderRadius: 1 }}>
                  <Typography variant='subtitle2' fontWeight='bold'>Depósito de Colateral</Typography>
                  <Typography variant='body2' sx={{ mt: 0.5 }}>
                    Firma: <code>{launchResult.steps.deposit.signature}</code>
                  </Typography>
                  {launchResult.steps.deposit.error && (
                    <Alert severity='error' sx={{ mt: 1 }}>
                      {launchResult.steps.deposit.error}
                    </Alert>
                  )}
                </Box>
              )}
              {launchResult.steps.activation && (
                <Box sx={{ mb: 2, p: 2, bgcolor: 'grey.100', borderRadius: 1 }}>
                  <Typography variant='subtitle2' fontWeight='bold'>Activación</Typography>
                  <Typography variant='body2' sx={{ mt: 0.5 }}>
                    Firma: <code>{launchResult.steps.activation.signature}</code>
                  </Typography>
                  {launchResult.steps.activation.error && (
                    <Alert severity='error' sx={{ mt: 1 }}>
                      {launchResult.steps.activation.error}
                    </Alert>
                  )}
                </Box>
              )}
              {launchResult.errors.length > 0 && (
                <Alert severity='error' sx={{ mt: 1 }}>
                  <ul style={{ margin: 0, paddingLeft: 20 }}>
                    {launchResult.errors.map((e: string, i: number) => (
                      <li key={i}>{e}</li>
                    ))}
                  </ul>
                </Alert>
              )}
            </Box>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setLaunchResult(null)}>Cerrar</Button>
          </DialogActions>
        </Dialog>
      )}

      {/* Launch Error Alert */}
      {launchError && (
        <Dialog open={!!launchError} onClose={() => setLaunchError(null)}>
          <DialogTitle>Error</DialogTitle>
          <DialogContent>
            <DialogContentText>{launchError}</DialogContentText>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setLaunchError(null)} color='primary'>Entendido</Button>
          </DialogActions>
        </Dialog>
      )}

      {/* Invest Dialog */}
      {campaign && (
        <InvestDialog
          open={investDialogOpen}
          setOpen={setInvestDialogOpen}
          campaign={campaign}
        />
      )}

      {/* Claim Return Dialog */}
      {selectedInvestment && (
        <ClaimReturnDialog
          open={claimDialogOpen}
          setOpen={handleCloseClaim}
          investment={selectedInvestment}
          campaignName={campaign?.name}
        />
      )}

      {/* Confirm Investment Dialog */}
      <Dialog open={confirmInvestmentDialog.open} onClose={handleCloseApproveInvestment} maxWidth='sm' fullWidth>
        <DialogTitle>Aprobar Inversion</DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ mb: 3 }}>
            Esta accion confirma la inversion y la habilita para el calculo y reclamo de retornos.
          </DialogContentText>
          <TextField
            fullWidth
            required
            label='Tx Signature'
            value={confirmInvestmentDialog.txSignature}
            onChange={(event) =>
              setConfirmInvestmentDialog(prev => ({
                ...prev,
                txSignature: event.target.value,
              }))
            }
            placeholder='Ej: 5Nf...'
            helperText='Ingresa la firma de transaccion on-chain que confirma la inversion.'
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseApproveInvestment} disabled={isConfirmingInvestment}>
            Cancelar
          </Button>
          <Button
            variant='contained'
            onClick={handleSubmitApproveInvestment}
            disabled={isConfirmingInvestment || !confirmInvestmentDialog.txSignature.trim()}
          >
            {isConfirmingInvestment ? <CircularProgress size={18} color='inherit' /> : 'Confirmar Inversion'}
          </Button>
        </DialogActions>
      </Dialog>
    </Grid>
  )
}

// Launch Panel Component
interface LaunchPanelProps {
  campaignId: string
  campaign: any
  launchStatus: any
  isLoading: boolean
  isLaunching: boolean
  isSyncing: boolean
  onLaunch: () => void
  onSync: () => void
  launchResult: any
  launchError: string | null
  refetchLaunchStatus: () => void
  setLaunchConfirmOpen: (open: boolean) => void
}

const LaunchPanel = ({
  campaignId,
  campaign,
  launchStatus,
  isLoading,
  isLaunching,
  isSyncing,
  onLaunch,
  onSync,
  launchResult,
  launchError,
  refetchLaunchStatus,
  setLaunchConfirmOpen,
}: LaunchPanelProps) => {
  if (isLoading) {
    return (
      <Box sx={{ p: 2, textAlign: 'center' }}>
        <CircularProgress size={24} />
        <Typography variant='body2' color='text.secondary' sx={{ mt: 1 }}>
          Cargando estado de lanzamiento...
        </Typography>
      </Box>
    )
  }

  if (!launchStatus) {
    return (
      <Alert severity='warning'>
        No se pudo cargar el estado de lanzamiento.
        <Button size='small' onClick={refetchLaunchStatus} sx={{ ml: 1 }}>
          Reintentar
        </Button>
      </Alert>
    )
  }

  const { canLaunch, blockers, warnings, collateral, schedule, authority, transactions, onChainState } = launchStatus
  const isTerminal = ['settled', 'failed', 'cancelled', 'success', 'partial_success'].includes(onChainState)
  const isAlreadyActive = onChainState === 'active'

  const formatAmount = (amount: number, decimals: number) => {
    return (amount / Math.pow(10, decimals)).toLocaleString()
  }

  return (
    <Box sx={{ mb: 3 }}>
      <Typography variant='h6' fontWeight='bold' sx={{ mb: 2, color: 'primary.main' }}>
        Panel de Lanzamiento
      </Typography>

      {/* State Comparison */}
      <Box sx={{ mb: 2, p: 2, bgcolor: 'grey.50', borderRadius: 1, border: '1px solid', borderColor: 'divider' }}>
        <Typography variant='subtitle2' fontWeight='bold'>Comparación de Estado</Typography>
        <Box display='flex' gap={4} flexWrap='wrap' sx={{ mt: 1 }}>
          <Box>
            <Typography variant='caption' color='text.secondary'>Estado en DB</Typography>
            <Chip
              label={stateLabels[campaign.state as SolanaCampaignState] || campaign.state}
              color={stateColors[campaign.state as SolanaCampaignState] || 'default'}
              size='small'
            />
          </Box>
          <Box>
            <Typography variant='caption' color='text.secondary'>Estado On-Chain</Typography>
            <Chip
              label={stateLabels[onChainState as SolanaCampaignState] || onChainState}
              color={stateColors[onChainState as SolanaCampaignState] || 'default'}
              size='small'
            />
          </Box>
          {campaign.state !== onChainState && (
            <Alert severity='warning' sx={{ mt: 1, minWidth: 200 }}>
              <strong>Desincronizado:</strong> El estado en DB no coincide con la cadena.
              <Button size='small' onClick={onSync} sx={{ ml: 1 }} disabled={isSyncing}>
                {isSyncing ? 'Sincronizando...' : 'Sincronizar'}
              </Button>
            </Alert>
          )}
        </Box>
      </Box>

      {/* Collateral Status */}
      <Box sx={{ mb: 2, p: 2, bgcolor: 'grey.50', borderRadius: 1, border: '1px solid', borderColor: 'divider' }}>
        <Typography variant='subtitle2' fontWeight='bold'>Estado del Colateral</Typography>
        <Grid container spacing={2} sx={{ mt: 1 }}>
          <Grid item xs={6}>
            <Typography variant='caption' color='text.secondary'>Requerido</Typography>
            <Typography variant='body2' fontFamily='monospace'>
              {formatAmount(collateral.required, collateral.decimals)} HNL
            </Typography>
          </Grid>
          <Grid item xs={6}>
            <Typography variant='caption' color='text.secondary'>Depositado (on-chain)</Typography>
            <Typography variant='body2' fontFamily='monospace' color={collateral.depositedOnChain >= collateral.required ? 'success.main' : 'text.primary'}>
              {formatAmount(collateral.depositedOnChain, collateral.decimals)} HNL
            </Typography>
          </Grid>
          <Grid item xs={6}>
            <Typography variant='caption' color='text.secondary'>Depositado (DB)</Typography>
            <Typography variant='body2' fontFamily='monospace'>
              {formatAmount(collateral.depositedInDb, collateral.decimals)} HNL
            </Typography>
          </Grid>
          <Grid item xs={6}>
            <Typography variant='caption' color='text.secondary'>Restante</Typography>
            <Typography variant='body2' fontFamily='monospace' color={collateral.remaining > 0 ? 'warning.main' : 'success.main'}>
              {formatAmount(collateral.remaining, collateral.decimals)} HNL
            </Typography>
          </Grid>
          <Grid item xs={6}>
            <Typography variant='caption' color='text.secondary'>Saldo Backend</Typography>
            <Typography variant='body2' fontFamily='monospace'>
              {formatAmount(collateral.backendBalance, collateral.decimals)} HNL
            </Typography>
          </Grid>
          <Grid item xs={6}>
            <Typography variant='caption' color='text.secondary'>Mint</Typography>
            <Typography variant='body2' fontFamily='monospace' sx={{ fontSize: '0.7rem', wordBreak: 'break-all' }}>
              {collateral.mint}
            </Typography>
          </Grid>
        </Grid>
      </Box>

      {/* Schedule */}
      <Box sx={{ mb: 2, p: 2, bgcolor: 'grey.50', borderRadius: 1, border: '1px solid', borderColor: 'divider' }}>
        <Typography variant='subtitle2' fontWeight='bold'>Programación</Typography>
        <Grid container spacing={2} sx={{ mt: 1 }}>
          <Grid item xs={6}>
            <Typography variant='caption' color='text.secondary'>Inicio</Typography>
            <Typography variant='body2' color={schedule.startReached ? 'success.main' : 'warning.main'}>
              {new Date(schedule.startDate).toLocaleString()}
              {schedule.startReached ? ' ✓' : ' ⏳'}
            </Typography>
          </Grid>
          <Grid item xs={6}>
            <Typography variant='caption' color='text.secondary'>Fin</Typography>
            <Typography variant='body2' color={schedule.endPassed ? 'error.main' : 'text.primary'}>
              {new Date(schedule.endDate).toLocaleString()}
              {schedule.endPassed ? ' ✗' : ''}
            </Typography>
          </Grid>
        </Grid>
      </Box>

      {/* Authority */}
      <Box sx={{ mb: 2, p: 2, bgcolor: 'grey.50', borderRadius: 1, border: '1px solid', borderColor: 'divider' }}>
        <Typography variant='subtitle2' fontWeight='bold'>Autoridad de Operaciones</Typography>
        <Grid container spacing={2} sx={{ mt: 1 }}>
          <Grid item xs={12}>
            <Typography variant='caption' color='text.secondary'>Wallet Backend</Typography>
            <Typography variant='body2' fontFamily='monospace' sx={{ wordBreak: 'break-all' }}>
              {authority.backendWallet}
            </Typography>
          </Grid>
          <Grid item xs={12}>
            <Typography variant='caption' color='text.secondary'>Operations Authority On-Chain</Typography>
            <Typography variant='body2' fontFamily='monospace' sx={{ wordBreak: 'break-all' }}>
              {authority.platformOperationsAuthority}
            </Typography>
          </Grid>
          <Grid item xs={12} sx={{ mt: 1 }}>
            <Chip
              label={authority.matches ? 'Coinciden ✓' : 'NO coinciden ✗'}
              color={authority.matches ? 'success' : 'error'}
              size='small'
            />
          </Grid>
        </Grid>
      </Box>

      {/* Previous Transactions */}
      {(transactions.depositSignature || transactions.activationSignature) && (
        <Box sx={{ mb: 2, p: 2, bgcolor: 'grey.50', borderRadius: 1, border: '1px solid', borderColor: 'divider' }}>
          <Typography variant='subtitle2' fontWeight='bold'>Transacciones Previas</Typography>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            {transactions.depositSignature && (
              <Grid item xs={12} md={6}>
                <Typography variant='caption' color='text.secondary'>Depósito Colateral</Typography>
                <Typography variant='body2' fontFamily='monospace' sx={{ wordBreak: 'break-all' }}>
                  {transactions.depositSignature}
                </Typography>
              </Grid>
            )}
            {transactions.activationSignature && (
              <Grid item xs={12} md={6}>
                <Typography variant='caption' color='text.secondary'>Activación</Typography>
                <Typography variant='body2' fontFamily='monospace' sx={{ wordBreak: 'break-all' }}>
                  {transactions.activationSignature}
                </Typography>
              </Grid>
            )}
          </Grid>
        </Box>
      )}

      {/* Blockers & Warnings */}
      {(blockers.length > 0 || warnings.length > 0) && (
        <Box sx={{ mb: 2 }}>
          {blockers.map((blocker: string, i: number) => (
            <Alert key={i} severity='error' sx={{ mb: 1 }}>
              <strong>Bloqueo:</strong> {blocker}
            </Alert>
          ))}
          {warnings.map((warning: string, i: number) => (
            <Alert key={i} severity='warning' sx={{ mb: 1 }}>
              <strong>Advertencia:</strong> {warning}
            </Alert>
          ))}
        </Box>
      )}

      {/* Launch Button */}
      {!isTerminal && !isAlreadyActive && (
        <Box sx={{ mt: 2 }}>
          <Button
            variant='contained'
            color='primary'
            fullWidth
            size='large'
            startIcon={<i className='tabler-rocket' />}
            onClick={() => setLaunchConfirmOpen(true)}
            disabled={isLaunching || !canLaunch}
          >
            {isLaunching ? 'Lanzando...' : canLaunch ? 'Preparar y Activar Campaña' : 'Lanzamiento bloqueado (ver detalles arriba)'}
          </Button>
        </Box>
      )}

      {/* Already Active */}
      {isAlreadyActive && (
        <Alert severity='success' sx={{ mt: 2 }}>
          <Typography variant='subtitle2' fontWeight='bold'>Campaña Activa</Typography>
          <Typography variant='body2'>
            La campaña está activa on-chain y aceptando inversiones.
          </Typography>
        </Alert>
      )}

      {/* Terminal State */}
      {isTerminal && (
        <Alert severity={onChainState === 'failed' ? 'error' : onChainState === 'cancelled' ? 'warning' : 'success'} sx={{ mt: 2 }}>
          <Typography variant='subtitle2' fontWeight='bold'>Estado Terminal: {stateLabels[onChainState as SolanaCampaignState] || onChainState}</Typography>
          <Typography variant='body2'>
            No se pueden realizar más acciones de lanzamiento en esta campaña.
          </Typography>
        </Alert>
      )}

      {/* Sync Button */}
      <Button
        variant='outlined'
        fullWidth
        startIcon={<i className='tabler-refresh' />}
        onClick={onSync}
        disabled={isSyncing}
        sx={{ mt: 2 }}
      >
        {isSyncing ? 'Sincronizando...' : 'Sincronizar desde On-Chain'}
      </Button>
    </Box>
  )
}

function formatAmount(amount: number, decimals: number) {
  return (amount / Math.pow(10, decimals)).toLocaleString()
}

export default SolanaCampaignDetailPage