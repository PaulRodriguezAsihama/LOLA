// MUI Imports
import Grid from '@mui/material/Grid'


// Component Imports

import { Project } from '@/types/types'
import ProyectoRecaudacionesListTable from './ProyectoRecaudacionesList'

const ProyectosRecaudacionesList = ({ projectsData }: { projectsData?: Project[] }) => {
  return (
    <Grid container spacing={6}>
     
      <Grid item xs={12}>
        <ProyectoRecaudacionesListTable projectsData={projectsData} />
      </Grid>
    </Grid>
  )
}

export default ProyectosRecaudacionesList
