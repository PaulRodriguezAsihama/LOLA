'use client'

import Link from 'next/link'
import Grid from '@mui/material/Grid'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Chip from '@mui/material/Chip'
import { useSolanaProjectsQuery } from '@/peticiones/solanaProjects'
import { useSolanaCampaignsQuery } from '@/peticiones/solanaCampaigns'
import '../../../globals.css'

const stateColors: Record<string, 'default' | 'primary' | 'success' | 'warning' | 'error' | 'info'> = {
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

const stateLabels: Record<string, string> = {
  draft: 'Borrador',
  collateral_pending: 'Colateral Pendiente',
  active: 'Activa',
  partial_success: 'Éxito Parcial',
  success: 'Exitosa',
  settlement_pending: 'Liquidación Pendiente',
  settled: 'Liquidada',
  failed: 'Fallida',
  cancelled: 'Cancelada',
  unknown: 'Desconocido',
}

const MemecoinsPage = () => {
  const { projects, isLoading: projectsLoading, error: projectsError } = useSolanaProjectsQuery()
  const { campaigns, isLoading: campaignsLoading } = useSolanaCampaignsQuery()
  const memeWebBase =
    process.env.NEXT_PUBLIC_MEME_WEB_URL?.replace(/\/$/, '') ?? 'http://localhost:3001'

  // Find campaign for each project
  const getCampaignForProject = (projectId: string) => {
    return campaigns.find(c => c.projectId === projectId)
  }

  const getCampaignState = (projectId: string) => {
    const campaign = getCampaignForProject(projectId)
    return campaign?.state || 'unknown'
  }

  const isLoading = projectsLoading || campaignsLoading

  return (
    <Grid container spacing={6}>
      <Grid item xs={12} display='flex' justifyContent='space-between' alignItems='center'>
        <Box>
          <Typography variant='h4' fontWeight='bold'>
            Memecoins
          </Typography>
          <Typography variant='body1' color='text.secondary' sx={{ mt: 1 }}>
            Tokens meme lanzados desde el admin. La página pública vive en {memeWebBase}/meme/[SYMBOL].
          </Typography>
        </Box>
        <Link href='/dashboards/memecoins/create' passHref legacyBehavior>
          <Button variant='contained' component='a' startIcon={<i className='tabler-plus' />}>
            Nueva memecoin
          </Button>
        </Link>
      </Grid>

      <Grid item xs={12}>
        <Card>
          <CardContent>
            {isLoading ? (
              <Box display='flex' justifyContent='center' p={4}>
                <CircularProgress />
              </Box>
            ) : projectsError ? (
              <Alert severity='error'>No se pudieron cargar los proyectos Solana.</Alert>
            ) : projects.length === 0 ? (
              <Alert severity='info'>
                Aún no hay proyectos. <Link href='/dashboards/memecoins/create'>Lanza la primera memecoin</Link>.
              </Alert>
            ) : (
              <Grid container spacing={3}>
                {projects.map(p => {
                  const campaign = getCampaignForProject(p.projectId)
                  const campaignState = campaign?.state || 'unknown'
                  return (
                    <Grid item xs={12} md={6} lg={4} key={p.projectId}>
                      <Card variant='outlined'>
                        <CardContent>
                          <Typography variant='h6' fontWeight='bold'>
                            {p.name} (${p.symbol})
                          </Typography>
                          <Typography variant='body2' color='text.secondary'>
                            Supply: {p.supply.toLocaleString()} · Decimals: {p.decimals} · Proyecto: {p.status}
                          </Typography>
                          {campaign && (
                            <>
                              <Typography variant='body2' color='text.secondary' sx={{ mt: 0.5 }}>
                                Campaña: <strong>{campaign.name}</strong>
                              </Typography>
                              <Box sx={{ mt: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
                                <Chip
                                  label={stateLabels[campaignState] || campaignState}
                                  color={stateColors[campaignState] || 'default'}
                                  size='small'
                                />
                              </Box>
                            </>
                          )}
                          <Typography variant='caption' sx={{ wordBreak: 'break-all', mt: 1 }}>
                            Mint: {p.mintPda}
                          </Typography>
                          <Box mt={2} display='flex' gap={2} flexWrap='wrap'>
                            <Link href={`${memeWebBase}/meme/${p.symbol}`} target='_blank'>
                              Ver página pública
                            </Link>
                            {campaign && (
                              <Link
                                href={`/dashboards/solana-campaigns/${campaign.campaignId}`}
                                style={{ textDecoration: 'none' }}
                              >
                                <Button variant='outlined' size='small' startIcon={<i className='tabler-rocket' />}>
                                  Gestionar lanzamiento
                                </Button>
                              </Link>
                            )}
                          </Box>
                        </CardContent>
                      </Card>
                    </Grid>
                  )
                })}
              </Grid>
            )}
          </CardContent>
        </Card>
      </Grid>
    </Grid>
  )
}

export default MemecoinsPage
