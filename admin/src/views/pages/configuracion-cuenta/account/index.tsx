// MUI Imports
import Grid from '@mui/material/Grid'

// Component Imports
import AccountDetails from './DetallesCuenta'
// import AccountDelete from './AccountDelete'
// import { Manager } from '@/types/types'
import { useEffect, useState } from 'react'
import { useUserQuery, useWhoIAmQuery } from '@/peticiones/user'
import { CircularProgress } from '@mui/material'

const Account = () => {
  const [userId, setUserId] = useState('')
  const { idData } = useWhoIAmQuery()

  useEffect(() => {
    if (idData) {
      setUserId(idData)
    }
  }, [idData])

  const { userData: userInfo, isLoading: loadingUserInfo } = useUserQuery({ id: String(userId) }, { enabled: !!userId })

  return loadingUserInfo ? (
    <CircularProgress size={20} color='inherit' />
  ) : (
    <Grid container spacing={6}>
      <Grid item xs={12}>
        <AccountDetails initialValues={userInfo} />
      </Grid>
      {/* <Grid item xs={12}>
        <AccountDelete />
      </Grid> */}
    </Grid>
  )
}

export default Account
