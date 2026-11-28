'use client'

// Component Imports
// MUI Imports
import Grid from '@mui/material/Grid'

import StepperProject from '@/views/apps/proyectos/pasos/StepperProject'
import { usePathname } from 'next/navigation'
import { useProjectQuery } from '@/peticiones/projects'
import { CircularProgress } from '@mui/material'

const UpdateProyectosApp = () => {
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
  } = useProjectQuery({
    slug: proyectosSlug
  })

  return (
    <Grid container>
      <Grid item xs={12}>
        {loading ? <CircularProgress size={20} color='inherit' /> : <StepperProject initialValues={project} />}
      </Grid>
    </Grid>
  )
}

export default UpdateProyectosApp
