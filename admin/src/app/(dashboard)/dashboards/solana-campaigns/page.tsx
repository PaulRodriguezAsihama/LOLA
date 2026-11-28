'use client'

import { useState, useMemo, useEffect } from 'react'
import Link from 'next/link'
import Grid from '@mui/material/Grid'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import CircularProgress from '@mui/material/CircularProgress'
import Box from '@mui/material/Box'
import TextField from '@mui/material/TextField'
import Alert from '@mui/material/Alert'
import { jwtDecode } from 'jwt-decode'
import Cookies from 'js-cookie'
import type { LoginJWTResponse } from '@/types/types'
import { useSolanaCampaignsQuery } from '@/peticiones/solanaCampaigns'
import type { SolanaCampaignState } from '@/types/solana-types'
import '../../../globals.css'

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

const shortAddress = (address: string) => `${address.slice(0, 6)}...${address.slice(-4)}`

const SolanaCampaignsListPage = () => {
  const { campaigns, isLoading } = useSolanaCampaignsQuery()
  const [searchTerm, setSearchTerm] = useState('')
  const [isAuthorized, setIsAuthorized] = useState<boolean | null>(null)
  const [currentRole, setCurrentRole] = useState<string | null>(null)

  useEffect(() => {
    const cookies = Cookies.get('AUTH_CRED')
    if (!cookies) {
      return
    }

    try {
      const token = JSON.parse(cookies)['token']
      const decoded: LoginJWTResponse = jwtDecode(token)
      const role = (decoded.role || decoded.type || '').toString().toUpperCase()
      setCurrentRole(role)
      setIsAuthorized(['USER', 'ADM', 'SUPER'].includes(role))
    } catch {
      setIsAuthorized(false)
    }
  }, [])

  const filteredCampaigns = useMemo(() => {
    if (!searchTerm.trim()) return campaigns

    const term = searchTerm.toLowerCase()
    return campaigns.filter(
      (c) =>
        c.name.toLowerCase().includes(term) ||
        c.campaignId.toLowerCase().includes(term) ||
        c.projectId.toLowerCase().includes(term)
    )
  }, [campaigns, searchTerm])

  if (isAuthorized === false) {
    return (
      <Grid container spacing={6}>
        <Grid item xs={12}>
          <Alert severity='warning'>
            No tienes permisos para acceder a esta p&aacute;gina. Debes iniciar sesi&oacute;n para ver las campa&ntilde;as.{' '}
            <Link href='/login'>Iniciar sesi&oacute;n</Link>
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

  return (
    <Grid container spacing={6}>
      <Grid item xs={12} display='flex' justifyContent='space-between' alignItems='center'>
        <Typography variant='h4' fontWeight='bold'>
          Campañas Solana
        </Typography>
        {currentRole && ['ADM', 'SUPER'].includes(currentRole) && (
          <Link href="/dashboards/solana-campaigns/create">
            <Button variant='contained' startIcon={<i className='tabler-plus' />}>
              Nueva Campaña
            </Button>
          </Link>
        )}
      </Grid>

      <Grid item xs={12}>
        <Card>
          <CardContent>
            <Box sx={{ mb: 4, display: 'flex', gap: 2 }}>
              <TextField
                size='small'
                placeholder='Buscar por nombre, ID o proyecto...'
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                sx={{ minWidth: 320 }}
                InputProps={{
                  startAdornment: <i className='tabler-search' style={{ marginRight: 8 }} />,
                }}
              />
            </Box>

            {isLoading ? (
              <Box display='flex' justifyContent='center' p={8}>
                <CircularProgress />
              </Box>
            ) : filteredCampaigns.length === 0 ? (
              <Box textAlign='center' p={8}>
                <Typography variant='h6' color='text.secondary'>
                  {searchTerm
                    ? 'No se encontraron campañas con ese criterio de búsqueda.'
                    : 'No hay campañas Solana registradas. Cree la primera campaña.'}
                </Typography>
              </Box>
            ) : (
              <Box sx={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid #e0e0e0', textAlign: 'left' }}>
                      <th style={{ padding: '12px 16px', fontWeight: 600 }}>Nombre</th>
                      <th style={{ padding: '12px 16px', fontWeight: 600 }}>Campaign ID</th>
                      <th style={{ padding: '12px 16px', fontWeight: 600 }}>Proyecto</th>
                      <th style={{ padding: '12px 16px', fontWeight: 600 }}>Estado</th>
                      <th style={{ padding: '12px 16px', fontWeight: 600 }}>Meta (USDT)</th>
                      <th style={{ padding: '12px 16px', fontWeight: 600 }}>Inicio</th>
                      <th style={{ padding: '12px 16px', fontWeight: 600 }}>Fin</th>
                      <th style={{ padding: '12px 16px', fontWeight: 600 }}>Autoridad</th>
                      <th style={{ padding: '12px 16px', fontWeight: 600 }}>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredCampaigns.map((campaign) => (
                      <tr
                        key={campaign.campaignId}
                        style={{ borderBottom: '1px solid #f0f0f0' }}
                      >
                        <td style={{ padding: '12px 16px' }}>
                          <Typography fontWeight={500}>{campaign.name}</Typography>
                        </td>
                        <td style={{ padding: '12px 16px' }}>
                          <Typography variant='body2' sx={{ fontFamily: 'monospace', fontSize: 12 }}>
                            {shortAddress(campaign.campaignId)}
                          </Typography>
                        </td>
                        <td style={{ padding: '12px 16px' }}>
                          <Typography variant='body2' sx={{ fontFamily: 'monospace', fontSize: 12 }}>
                            {shortAddress(campaign.projectId)}
                          </Typography>
                        </td>
                        <td style={{ padding: '12px 16px' }}>
                          <Chip
                            label={stateLabels[campaign.state as SolanaCampaignState] || campaign.state}
                            color={stateColors[campaign.state as SolanaCampaignState] || 'default'}
                            size='small'
                          />
                        </td>
                        <td style={{ padding: '12px 16px' }}>
                          {campaign.fundingGoal.toLocaleString()}
                        </td>
                        <td style={{ padding: '12px 16px' }}>
                          {new Date(campaign.startDate).toLocaleDateString()}
                        </td>
                        <td style={{ padding: '12px 16px' }}>
                          {new Date(campaign.endDate).toLocaleDateString()}
                        </td>
                        <td style={{ padding: '12px 16px' }}>
                          <Typography variant='body2' sx={{ fontFamily: 'monospace', fontSize: 12 }}>
                            {shortAddress(campaign.authority)}
                          </Typography>
                        </td>
                        <td style={{ padding: '12px 16px' }}>
                          <Link href={`/dashboards/solana-campaigns/${campaign.campaignId}`}>
                            <Button variant='outlined' size='small'>Gestionar</Button>
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Box>
            )}
          </CardContent>
        </Card>
      </Grid>
    </Grid>
  )
}

export default SolanaCampaignsListPage
