// MUI Imports
import Grid from '@mui/material/Grid'

// Component Imports

import { Project } from '@/types/types'
import ProyectoNoticiasListTable from './ProyectoNoticiasList'

const ProyectosNoticiasList = ({ projectsData }: { projectsData?: Project[] }) => {
  return (
    <Grid container spacing={6}>
      <Grid item xs={12}>
        <ProyectoNoticiasListTable projectsData={projectsData} />
      </Grid>
    </Grid>
  )
}

export default ProyectosNoticiasList
