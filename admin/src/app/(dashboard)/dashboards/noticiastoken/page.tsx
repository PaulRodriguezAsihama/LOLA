'use client'
// Component Imports
// MUI Imports

import { CircularProgress } from '@mui/material'
import Grid from '@mui/material/Grid'
import '../../../globals.css'

import { useGetNewsAdminQuery } from '@/peticiones/news'
import NoticiasTokenListCard from '@/views/apps/noticiastoken/list/NoticiasTokenListCard'


const NoticiasTokenApp = () => {


  const {
      news,
      isLoading: loading
      // error
    } = useGetNewsAdminQuery({
      slug: null
    })
  

  return (
    <Grid container>
      <Grid item xs={12}>
        {loading ? <CircularProgress size={20} color='inherit' /> : <NoticiasTokenListCard initialValues={news} id={''} />}
      </Grid>
    </Grid>
  )
}

export default NoticiasTokenApp
