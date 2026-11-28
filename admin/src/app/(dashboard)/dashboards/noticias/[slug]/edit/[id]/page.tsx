'use client'

// Component Imports
// MUI Imports
import Grid from '@mui/material/Grid'

import { useParams } from 'next/navigation'
import { CircularProgress } from '@mui/material'

import { useGetNewQuery } from '@/peticiones/news'
import CrearEditarNoticia from '@/views/apps/noticias/list/CrearEditarNoticia'

const NoticiasEditarPage = () => {
  // Vars

  const { slug, id } = useParams() as { slug: string; id: string }


  const {
    news,
    isLoading: loading
    // error
  } = useGetNewQuery({
    slug: id
  })

  return (
    <Grid container>
      <Grid item xs={12}>
        {loading ? <CircularProgress size={20} color='inherit' /> : <CrearEditarNoticia initialValues={news} idProyecto={slug} />}
      </Grid>
    </Grid>
  )
}

export default NoticiasEditarPage
