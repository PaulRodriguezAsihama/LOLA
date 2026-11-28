// Component Imports
// MUI Imports
import Grid from '@mui/material/Grid'


import StepperProject from '@/views/apps/proyectos/pasos/StepperProject'

const ProyectosApp = () => {
  // Vars


  return (
    <Grid container>
      <Grid item xs={12}>
        <StepperProject />
      </Grid>
    </Grid>
  )
}

export default ProyectosApp
