'use client'

// Component Imports
// MUI Imports
import Grid from '@mui/material/Grid'

import { useParams} from 'next/navigation'
import CrearEditarNoticia from '@/views/apps/noticias/list/CrearEditarNoticia'

const NoticiasCrearPage = () => {
  // Vars
  const { slug } = useParams() as { slug: string}


  return (
    <Grid container>
      <Grid item xs={12}>
        {<CrearEditarNoticia idProyecto={slug} />}
      </Grid>
    </Grid>
  )
}

export default NoticiasCrearPage
