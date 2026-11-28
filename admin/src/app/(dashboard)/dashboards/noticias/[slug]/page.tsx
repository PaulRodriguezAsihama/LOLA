'use client'

// Component Imports
// MUI Imports
import Grid from '@mui/material/Grid'

import { useParams } from 'next/navigation'
import { CircularProgress } from '@mui/material'
import NoticiasListCard from '@/views/apps/noticias/list/NoticiasListCard'
import { useGetNewsAdminQuery } from '@/peticiones/news'

const NoticiasPage = () => {
  // Vars
  const { slug } = useParams() as { slug: string; }

  const {
      news,
      isLoading: loading
      // error
    } = useGetNewsAdminQuery({
      slug: slug
    })
  

  return (
    <Grid container>
      <Grid item xs={12}>
        {loading ? <CircularProgress size={20} color='inherit' /> : <NoticiasListCard initialValues={news} id={slug} />}
      </Grid>
    </Grid>
  )
}

export default NoticiasPage
