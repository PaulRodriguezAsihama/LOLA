'use client'
// MUI Imports
import Grid from '@mui/material/Grid'

// Type Imports
// import UsuarioCard from './UsuarioCard'
// import { UsersType } from '@/types/apps/userTypes'
// import UsuarioListCards from './UsuarioCard'

import UsuarioEstadisticasListTable from './UsuariosEstadisticasListTable'

const UsuariosEstadísticasList = ({values}: any) => {
  return (
    <>
      <Grid container spacing={6}>
        <Grid item xs={12}>
          <UsuarioEstadisticasListTable tableData={values} />
        </Grid>
      </Grid>
    </>
  )
}

export default UsuariosEstadísticasList
