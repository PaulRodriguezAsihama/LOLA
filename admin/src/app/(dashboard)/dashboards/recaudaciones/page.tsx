'use client'
// Component Imports
// MUI Imports
import { useProjectsQuery } from '@/peticiones/projects'
import { CircularProgress } from '@mui/material'
import Grid from '@mui/material/Grid'
import '../../../globals.css'

import { useState } from 'react'
import ProyectosRecaudacionesList from '@/views/apps/recaudaciones/list/proyectosRecaudaciones'

// Data Imports

/**
 * ! If you need data using an API call, uncomment the below API code, update the `process.env.API_URL` variable in the
 * ! `.env` file found at root of your project and also update the API endpoints like `/apps/invoice` in below example.
 * ! Also, remove the above server action import and the action itself from the `src/app/server/actions.ts` file to clean up unused code
 * ! because we've used the server action for getting our static data.
 */

/* const getInvoiceData = async () => {
  // Vars
  const res = await fetch(`${process.env.API_URL}/apps/invoice`)

  if (!res.ok) {
    throw new Error('Failed to fetch invoice data')
  }

  return res.json()
} */

const RecaudacionesApp = () => {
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
          <ProyectosRecaudacionesList projectsData={projectsData} />
        )}
      </Grid>
    </Grid>
  )
}

export default RecaudacionesApp
