'use client'

import { useEffect, useState } from 'react'
import type { SyntheticEvent } from 'react'

import Grid from '@mui/material/Grid'
import CircularProgress from '@mui/material/CircularProgress'
import Tab from '@mui/material/Tab'
import TabContext from '@mui/lab/TabContext'
import TabPanel from '@mui/lab/TabPanel'
import CustomTabList from '@core/components/mui/TabList'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'

import { jwtDecode } from 'jwt-decode'
import Cookies from 'js-cookie'
import { LoginJWTResponse } from '@/types/types'
import { useArchivedProjectsQuery } from '@/peticiones/projects'
import { useTestCampaignsQuery } from '@/peticiones/solanaCampaigns'
import ProyectosArchivedList from '@views/apps/proyectos/archived'
import TestCampaignsTable from '@views/apps/proyectos/archived/TestCampaignsTable'
import '../../../globals.css'

function getNormalizedRole(dataDecoded: LoginJWTResponse & { type?: string }) {
  const rawRole = dataDecoded?.role || dataDecoded?.type || ''
  return String(rawRole).trim().toUpperCase()
}

const ProyectosAntiguosApp = () => {
  const [activeTab, setActiveTab] = useState<'archived' | 'test-campaigns'>('archived')
  const limit = 400
  const [dataDecoded, setDataDecoded] = useState<LoginJWTResponse | null>(null)
  const [isAuthLoaded, setIsAuthLoaded] = useState(false)

  useEffect(() => {
    const cookies = Cookies.get('AUTH_CRED')
    if (!cookies) {
      setIsAuthLoaded(true)
      return
    }
    try {
      const token = JSON.parse(cookies)['token']
      const decoded: LoginJWTResponse = jwtDecode(token)
      setDataDecoded(decoded)
    } catch {}
    finally {
      setIsAuthLoaded(true)
    }
  }, [])

  const normalizedRole = dataDecoded ? getNormalizedRole(dataDecoded) : ''
  const isSuper = normalizedRole === 'SUPER'
  const isAuthenticated = !!normalizedRole

  const { archivedData, isLoading } = useArchivedProjectsQuery({ limit, page: 1 })
  const { campaigns: testCampaigns, isLoading: testLoading } = useTestCampaignsQuery()

  const handleChange = (event: SyntheticEvent, value: string) => {
    setActiveTab(value as 'archived' | 'test-campaigns')
  }

  if (!isAuthLoaded) {
    return (
      <Grid container>
        <Grid item xs={12}>
          <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
            <CircularProgress size={50} color='inherit' />
          </Box>
        </Grid>
      </Grid>
    )
  }

  if (!isAuthenticated) {
    return (
      <Grid container>
        <Grid item xs={12}>
          <Box sx={{ textAlign: 'center', padding: '20px' }}>
            <Typography variant='h6' color='error'>No autenticado</Typography>
            <Typography variant='body1' color='text.secondary' paragraph>
              Inicia sesión para acceder a esta página.
            </Typography>
          </Box>
        </Grid>
      </Grid>
    )
  }

  return (
    <Grid container spacing={6}>
      <Grid item xs={12}>
        <TabContext value={activeTab}>
          <CustomTabList onChange={handleChange} variant='scrollable' pill='true'>
            <Tab label='Proyectos eliminados' value='archived' />
            {isSuper && <Tab label='Campañas E2E' value='test-campaigns' />}
          </CustomTabList>

          <TabPanel value='archived' className='p-0'>
            {isLoading ? (
              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                  height: '100vh',
                }}
              >
                <CircularProgress size={50} color='inherit' />
              </Box>
            ) : (
              <ProyectosArchivedList projectsData={archivedData} role={normalizedRole} />
            )}
          </TabPanel>

          {isSuper && (
            <TabPanel value='test-campaigns' className='p-0'>
              <TestCampaignsTable
                campaigns={testCampaigns}
                isLoading={testLoading}
                role={normalizedRole}
              />
            </TabPanel>
          )}
        </TabContext>
      </Grid>
    </Grid>
  )
}

export default ProyectosAntiguosApp