'use client'

// Component Imports
// MUI Imports
import Grid from '@mui/material/Grid'


import CrearEditarNoticia from '@/views/apps/noticiastoken/list/CrearEditarNoticia'

const NoticiasTokenCrearPage = () => {
  // Vars



  return (
    <Grid container>
      <Grid item xs={12}>
        {<CrearEditarNoticia  />}
      </Grid>
    </Grid>
  )
}

export default NoticiasTokenCrearPage
