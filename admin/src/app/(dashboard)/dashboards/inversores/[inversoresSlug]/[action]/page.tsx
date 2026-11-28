'use client'

// Component Imports
// MUI Imports
import Grid from '@mui/material/Grid'

import { usePathname } from 'next/navigation'
import { CircularProgress } from '@mui/material'

import { useCampaignInvestmentsQuery } from '@/peticiones/campaigns'
import UsuariosEstadísticasList from '@/views/apps/usuarios/list/usuariosEstadisticas'

const VerEstadisticasApp = () => {
  // Vars
  const pathname = usePathname()

  const getQuery = () => {
    const segments = pathname.split('/')
    return {
      inversoresSlug: segments[3] || '',
      action: segments[4] || ''
    }
  }

  const query = getQuery()
  const inversoresSlug = query.inversoresSlug

  const {
    stats,
    isLoading: loading
    // error
  } = useCampaignInvestmentsQuery(
    {
      slug: inversoresSlug
    }
  )

  return (
    <Grid container>
      <Grid item xs={12}>
        {loading ? <CircularProgress size={20} color='inherit' /> : <UsuariosEstadísticasList values={stats}/>}
      </Grid>
    </Grid>
  )
}

export default VerEstadisticasApp
