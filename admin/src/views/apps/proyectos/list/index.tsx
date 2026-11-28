// MUI Imports
import Grid from '@mui/material/Grid'


// Component Imports
import ProyectoListTable from './ProyectoListTable'
import { Project } from '@/types/types'

const ProyectosList = ({ projectsData, role }: { projectsData?: Project[], role:any }) => {
  return (
    <Grid container spacing={6}>
     
      <Grid item xs={12}>
        <ProyectoListTable projectsData={projectsData} role={role} />
      </Grid>
    </Grid>
  )
}

export default ProyectosList
