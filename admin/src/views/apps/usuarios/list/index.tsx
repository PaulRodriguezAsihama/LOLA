'use client'
// MUI Imports
import Grid from '@mui/material/Grid'

// Type Imports

// Component Imports
import UsuarioListTable from './UsuarioListTable'
// import UsuarioCard from './UsuarioCard'
// import { UsersType } from '@/types/apps/userTypes'
// import UsuarioListCards from './UsuarioCard'
import { useState } from 'react'
import { useUsersQuery } from '@/peticiones/user'
import { CircularProgress } from '@mui/material'

const UsuariosList = () => {
  const [
    page
    // setPage
  ] = useState<Number>(1)
  const [
    searchTerm
    // setSearchTerm
  ] = useState('')
  const limit = 200

  const {
    usersData,
    isLoading
    // error
  } = useUsersQuery({
    name: searchTerm,
    limit: limit,
    page
    // parent: null,
  })

  return (
    <>
      {isLoading ? (
        <CircularProgress size={40} color='inherit' />
      ) : (
        <Grid container spacing={6}>
          <Grid item xs={12}>
            <UsuarioListTable tableData={usersData} limit={limit} />
          </Grid>
        </Grid>
      )}
    </>
  )
}

export default UsuariosList
