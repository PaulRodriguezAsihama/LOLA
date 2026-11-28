'use client'
// Component Imports
// MUI Imports
import { useProjectsQuery } from '@/peticiones/projects'
import { CircularProgress } from '@mui/material'
import Grid from '@mui/material/Grid'
import '../../../globals.css'

import { useState } from 'react'

import ProyectosNoticiasList from '@/views/apps/noticias/list/ProyectosNoticias'


const NoticiasApp = () => {
  // Vars

  const [
    page
    // setPage
  ] = useState<Number>(1)
  const [
    searchTerm
    // setSearchTerm
  ] = useState('')
  const limit = 400

  const {
    projectsData,
    isLoading
    // error
  } = useProjectsQuery({
    name: searchTerm,
    limit: limit,
    page
    // parent: null,
  })

  return (
    <Grid container>
      <Grid item xs={12}>
        {isLoading ? (
          <CircularProgress
            size={50}
            color='inherit'
            sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', margin: 'auto', height: '100vh' }}
          />
        ) : (
          <ProyectosNoticiasList projectsData={projectsData} />
        )}
      </Grid>
    </Grid>
  )
}

export default NoticiasApp
