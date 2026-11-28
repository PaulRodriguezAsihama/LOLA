'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import Grid from '@mui/material/Grid'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import CardHeader from '@mui/material/CardHeader'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import CircularProgress from '@mui/material/CircularProgress'
import Box from '@mui/material/Box'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import Paper from '@mui/material/Paper'
import Alert from '@mui/material/Alert'
import Tooltip from '@mui/material/Tooltip'
import Divider from '@mui/material/Divider'
import SolanaWalletConnector from '@/components/shared/SolanaWalletConnector'
import ClaimReturnDialog from '@/components/dialogs/solana-reclamar-retorno'
import { useSolanaInvestmentsByInvestorQuery } from '@/peticiones/solanaInvestments'
import { useSolanaCampaignsQuery } from '@/peticiones/solanaCampaigns'
import type { SolanaInvestment, SolanaInvestmentStatus } from '@/types/solana-types'

const statusLabels: Record<SolanaInvestmentStatus, string> = {
  pending: 'Pendiente',
  confirmed: 'Confirmada',
  claimed: 'Reclamada',
  refunded: 'Reembolsada',
}

const statusColors: Record<SolanaInvestmentStatus, 'warning' | 'success' | 'info' | 'default'> = {
  pending: 'warning',
  confirmed: 'success',
  claimed: 'info',
  refunded: 'default',
}

const shortAddress = (address: string) => `${address.slice(0, 6)}...${address.slice(-4)}`

const MisInversionesPage = () => {
  const [walletAddress, setWalletAddress] = useState<string>('')
  const [claimDialogOpen, setClaimDialogOpen] = useState(false)
  const [selectedInvestment, setSelectedInvestment] = useState<SolanaInvestment | null>(null)

  const { investments, isLoading: investmentsLoading } = useSolanaInvestmentsByInvestorQuery(walletAddress)
  const { campaigns, isLoading: campaignsLoading } = useSolanaCampaignsQuery()

  const campaignMap = useMemo(() => {
    const map = new Map<string, string>()
    if (campaigns) {
      campaigns.forEach((c) => map.set(c.campaignId, c.name))
    }
    return map
  }, [campaigns])

  const loading = investmentsLoading || campaignsLoading

  const handleOpenClaim = (investment: SolanaInvestment) => {
    setSelectedInvestment(investment)
    setClaimDialogOpen(true)
  }

  const handleCloseClaim = () => {
    setClaimDialogOpen(false)
    setSelectedInvestment(null)
  }

  const getStatusSummary = () => {
    if (!investments || investments.length === 0) return null

    const pending = investments.filter((i) => i.status === 'pending').length
    const confirmed = investments.filter((i) => i.status === 'confirmed').length
    const claimed = investments.filter((i) => i.status === 'claimed').length
    const totalInvested = investments.reduce((sum, i) => sum + Number(i.amount), 0)
    const totalReturns = investments.reduce(
      (sum, i) => sum + (i.returns != null && i.status !== 'refunded' ? Number(i.returns) : 0),
      0
    )

    return { pending, confirmed, claimed, totalInvested, totalReturns }
  }

  const summary = getStatusSummary()

  return (
    <Grid container spacing={6}>
      {/* Page Header */}
      <Grid item xs={12}>
        <Box display='flex' justifyContent='space-between' alignItems='center' flexWrap='wrap' gap={2}>
          <Box>
            <Typography variant='h4'>Mis Inversiones</Typography>
            <Typography variant='body2' color='text.secondary'>
              Visualiza y gestiona tus inversiones en campañas Solana
            </Typography>
          </Box>
        </Box>
      </Grid>

      {/* Wallet Connection */}
      <Grid item xs={12}>
        <Card>
          <CardContent>
            <Typography variant='subtitle2' sx={{ mb: 2 }}>
              Wallet Solana
            </Typography>
            <SolanaWalletConnector
              onConnect={(addr) => setWalletAddress(addr)}
              onDisconnect={() => {
                setWalletAddress('')
              }}
            />
            {!walletAddress && (
              <Typography variant='caption' color='text.secondary' sx={{ mt: 1, display: 'block' }}>
                Conecta tu wallet Phantom para ver tus inversiones.
              </Typography>
            )}
            {walletAddress && (
              <Box mt={1}>
                <Chip
                  icon={<i className='tabler-wallet' />}
                  label={shortAddress(walletAddress)}
                  color='primary'
                  variant='outlined'
                  size='small'
                />
              </Box>
            )}
          </CardContent>
        </Card>
      </Grid>

      {/* Summary Cards (only when wallet connected) */}
      {walletAddress && summary && (
        <Grid item xs={12}>
          <Grid container spacing={4}>
            <Grid item xs={12} sm={6} md={3}>
              <Card>
                <CardContent sx={{ textAlign: 'center' }}>
                  <Typography variant='h5' color='primary.main' fontWeight='bold'>
                    ${summary.totalInvested.toLocaleString()}
                  </Typography>
                  <Typography variant='body2' color='text.secondary'>
                    Total Invertido
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Card>
                <CardContent sx={{ textAlign: 'center' }}>
                  <Typography variant='h5' color='success.main' fontWeight='bold'>
                    ${summary.totalReturns.toLocaleString()}
                  </Typography>
                  <Typography variant='body2' color='text.secondary'>
                    Retornos Totales
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Card>
                <CardContent sx={{ textAlign: 'center' }}>
                  <Typography variant='h5' color='warning.main' fontWeight='bold'>
                    {summary.pending}
                  </Typography>
                  <Typography variant='body2' color='text.secondary'>
                    Pendientes
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Card>
                <CardContent sx={{ textAlign: 'center' }}>
                  <Typography variant='h5' color='info.main' fontWeight='bold'>
                    {summary.claimed}
                  </Typography>
                  <Typography variant='body2' color='text.secondary'>
                    Reclamadas
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </Grid>
      )}

      {/* Investments Table */}
      <Grid item xs={12}>
        <Card>
          <CardHeader
            title='Inversiones'
            action={
              loading && (
                <Box display='flex' alignItems='center' gap={1}>
                  <CircularProgress size={20} />
                  <Typography variant='body2' color='text.secondary'>
                    Cargando...
                  </Typography>
                </Box>
              )
            }
          />
          <Divider />
          <CardContent sx={{ p: 0 }}>
            {!walletAddress ? (
              <Box p={4} textAlign='center'>
                <Typography variant='body1' color='text.secondary'>
                  Conecta tu wallet para ver tus inversiones.
                </Typography>
              </Box>
            ) : investments.length === 0 && !loading ? (
              <Box p={4} textAlign='center'>
                <Typography variant='body1' color='text.secondary'>
                  No tienes inversiones registradas con esta wallet.
                </Typography>
                <Box mt={2}>
                  <Link href="/dashboards/solana-campaigns">
                    <Button variant='contained' startIcon={<i className='tabler-coins' />}>
                      Ver Campañas
                    </Button>
                  </Link>
                </Box>
              </Box>
            ) : (
              <TableContainer component={Paper} elevation={0}>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell><strong>Campaña</strong></TableCell>
                      <TableCell><strong>Monto</strong></TableCell>
                      <TableCell><strong>Estado</strong></TableCell>
                      <TableCell><strong>Retorno</strong></TableCell>
                      <TableCell><strong>Fecha</strong></TableCell>
                      <TableCell><strong>Acción</strong></TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {investments.map((inv) => {
                      const campaignName = campaignMap.get(inv.campaignId) || inv.campaignId.slice(0, 8) + '...'
                      const canClaim = inv.status === 'confirmed' && !!inv.returns && Number(inv.returns) > 0

                      return (
                        <TableRow key={inv.id || inv.investmentId} hover>
                          <TableCell>
                            <Tooltip title='Ver campaña'>
                              <Link
                                href={`/dashboards/solana-campaigns/${inv.campaignId}`}
                                style={{ textDecoration: 'none', color: 'inherit' }}
                              >
                                <Typography variant='body2' fontWeight='medium' color='primary'>
                                  {campaignName}
                                </Typography>
                              </Link>
                            </Tooltip>
                          </TableCell>
                          <TableCell>
                            <Typography variant='body2' fontWeight='bold'>
                              ${Number(inv.amount).toLocaleString()} USDT
                            </Typography>
                          </TableCell>
                          <TableCell>
                            <Chip
                              label={statusLabels[inv.status] || inv.status}
                              color={statusColors[inv.status] || 'default'}
                              size='small'
                            />
                          </TableCell>
                          <TableCell>
                            {inv.returns != null ? (
                              <Typography
                                variant='body2'
                                fontWeight='bold'
                                color={canClaim ? 'success.main' : 'text.primary'}
                              >
                                ${Number(inv.returns).toLocaleString()} USDT
                              </Typography>
                            ) : (
                              <Typography variant='body2' color='text.secondary'>
                                —
                              </Typography>
                            )}
                          </TableCell>
                          <TableCell>
                            <Typography variant='body2' color='text.secondary'>
                              {new Date(inv.createdAt).toLocaleDateString()}
                            </Typography>
                          </TableCell>
                          <TableCell>
                            {canClaim ? (
                              <Button
                                variant='contained'
                                size='small'
                                color='success'
                                onClick={() => handleOpenClaim(inv)}
                                startIcon={<i className='tabler-currency-dollar' />}
                              >
                                Reclamar
                              </Button>
                            ) : inv.status === 'pending' ? (
                              <Chip label='Esperando confirmación' color='warning' size='small' variant='outlined' />
                            ) : inv.status === 'claimed' ? (
                              <Chip label='Reclamado' color='info' size='small' variant='outlined' />
                            ) : inv.status === 'refunded' ? (
                              <Chip label='Reembolsado' color='default' size='small' variant='outlined' />
                            ) : (
                              <Typography variant='body2' color='text.secondary'>
                                —
                              </Typography>
                            )}
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </CardContent>
        </Card>
      </Grid>

      {/* Network info */}
      {walletAddress && (
        <Grid item xs={12}>
          <Alert severity='info' icon={<i className='tabler-info-circle' />}>
            Tus inversiones se muestran en tiempo real. Para invertir en una nueva campaña,
            {' '}visita la{' '}
            <Link href='/dashboards/solana-campaigns' style={{ fontWeight: 'bold' }}>
              lista de campañas
            </Link>.
          </Alert>
        </Grid>
      )}

      {/* Claim Return Dialog */}
      {selectedInvestment && (
        <ClaimReturnDialog
          open={claimDialogOpen}
          setOpen={handleCloseClaim}
          investment={selectedInvestment}
          campaignName={campaignMap.get(selectedInvestment.campaignId) || ''}
        />
      )}
    </Grid>
  )
}

export default MisInversionesPage
