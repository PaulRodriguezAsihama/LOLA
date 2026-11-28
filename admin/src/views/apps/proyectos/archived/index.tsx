import Grid from '@mui/material/Grid'
import ProyectoArchivedTable from './ProyectoArchivedTable'
import { Project } from '@/types/types'

const ProyectosArchivedList = ({ projectsData, role }: { projectsData?: Project[]; role: any }) => {
  return (
    <Grid container spacing={6}>
      <Grid item xs={12}>
        <ProyectoArchivedTable projectsData={projectsData} role={role} />
      </Grid>
    </Grid>
  )
}

export default ProyectosArchivedList
