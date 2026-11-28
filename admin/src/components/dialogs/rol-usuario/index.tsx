'use client'

// React Imports
import { useState } from 'react'

// MUI Imports
import Grid from '@mui/material/Grid'
import Dialog from '@mui/material/Dialog'
import Button from '@mui/material/Button'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import Typography from '@mui/material/Typography'
import MenuItem from '@mui/material/MenuItem'
// import Chip from '@mui/material/Chip'
// import Switch from '@mui/material/Switch'
// import { FormControlLabel } from '@mui/material'

// Component Imports
import DialogCloseButton from '../DialogCloseButton'
import CustomTextField from '@core/components/mui/TextField'
import { useUpdateUserRoleMutation } from '@/peticiones/user'
import { CircularProgress } from '@mui/material'



type EditUserInfoProps = {
  open: boolean
  setOpen: (open: boolean) => void
  data?: any
}


const role = ['ADM', 'USER']

const RolUsuarioDialog = ({ open, setOpen, data }: EditUserInfoProps) => {
  // States
  const [userData, setUserData] = useState<EditUserInfoProps['data']>(data )
  const { mutate: updateUser, isLoading: loadingUser } = useUpdateUserRoleMutation()

  const handleClose = () => {
    setOpen(false)
    setUserData(data )
  }
  const handleSubmit = () => {
    updateUser({
      id: data?.id,
      input: { role: userData.role }
    })
  }
  return (
    <Dialog
      fullWidth
      open={open}
      onClose={handleClose}
      maxWidth='xs'
      scroll='body'
      sx={{ '& .MuiDialog-paper': { overflow: 'visible' } }}
    >
      <DialogCloseButton onClick={() => setOpen(false)} disableRipple>
        <i className='tabler-x' />
      </DialogCloseButton>
      <DialogTitle variant='h4' className='flex gap-2 flex-col text-start text-bold sm:pbs-8 sm:pbe-3 sm:pli-5'>
        Selecciona el rol de administrador.
        <Typography component='span' className='flex flex-col text-start'>
          Al asignar el rol de administrador, el usuario tendrá acceso a las funciones y privilegios reservados para los
          administradores de la plataforma.
        </Typography>
      </DialogTitle>
      <form onSubmit={e => e.preventDefault()}>
        <DialogContent className='overflow-visible pbs-0 mt-2'>
          <div className='flex'>
            <div>
              <Grid container spacing={5}>
                <Grid item xs={12}>
                  <div className='flex flex-col gap-2 text-start'>
                    <Typography variant='h5'>{`${userData?.name} ${userData?.lastName}`} </Typography>
                    <Typography>{userData?.email}</Typography>
                  </div>
                </Grid>
                <Grid item xs={24}>
                  <CustomTextField
                    select
                    fullWidth
                    label='Selecciona el rol que desea asignar'
                    name='role'
                    variant='outlined'
                    value={userData?.role}
                    onChange={e => setUserData({ ...userData, role: e.target.value })}
                  >
                    {role.map((item, index) => (
                      <MenuItem key={index} value={item}>
                        {item === 'ADM' ? 'Administrador' : item === 'USER' ? 'Usuario' : item}
                      </MenuItem>
                    ))}
                  </CustomTextField>
                </Grid>
              </Grid>
            </div>
          </div>
        </DialogContent>
        <DialogActions className='justify-around'>
          {!loadingUser ? (
            <Button variant='tonal' color='secondary' type='reset' onClick={handleClose} fullWidth>
              Cancelar
            </Button>
          ) : null}
          <Button variant='contained' onClick={handleSubmit} type='submit' fullWidth>
          {loadingUser ? <CircularProgress /> : 'Confirmar'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}

export default RolUsuarioDialog
