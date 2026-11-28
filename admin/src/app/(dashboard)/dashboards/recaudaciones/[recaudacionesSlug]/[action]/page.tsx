'use client'

// Component Imports
// MUI Imports
import Grid from '@mui/material/Grid'


import { usePathname } from 'next/navigation'
import { useProjectNoticeQuery } from '@/peticiones/projects'
import { CircularProgress } from '@mui/material'
import EstadisticasGraficos from '@/views/apps/recaudaciones/estadisticas/EstadisticasGraph'


const VerEstadisticasApp = () => {
  // Vars
  const pathname = usePathname()

  const getQuery = () => {
    const segments = pathname.split('/')
    return {
      proyectosSlug: segments[3] || '',
      action: segments[4] || ''
    }
  }

  const query = getQuery()
  const proyectosSlug = query.proyectosSlug

  const {
    project,
    isLoading: loading
    // error
  } = useProjectNoticeQuery({
    slug: proyectosSlug
  })

  return (
    <Grid container>
      <Grid item xs={12}>
        {loading ? <CircularProgress size={20} color='inherit' /> : <EstadisticasGraficos initialValues={project} />}
      </Grid>
    </Grid>
  )
}

export default VerEstadisticasApp
