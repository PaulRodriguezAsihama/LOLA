'use client'

// React Imports
import { useState } from 'react'

// MUI Imports
// import Grid from '@mui/material/Grid'
import Dialog from '@mui/material/Dialog'
import Button from '@mui/material/Button'
import DialogTitle from '@mui/material/DialogTitle'
// import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import Typography from '@mui/material/Typography'
// import Chip from '@mui/material/Chip'
// import MenuItem from '@mui/material/MenuItem'
// import Switch from '@mui/material/Switch'
// import { FormControlLabel } from '@mui/material'

// Component Imports
import DialogCloseButton from '../DialogCloseButton'
import { useUpdateUserMutation } from '@/peticiones/user'
import { CircularProgress } from '@mui/material'
// import CustomTextField from '@core/components/mui/TextField'

type EditUserInfoData = {
  firstName?: string
  lastName?: string
  userName?: string
  billingEmail?: string
  status?: string
  taxId?: string
  contact?: string
  language?: string[]
  country?: string
  blocked?: boolean
  id?:any
}

type EditUserInfoProps = {
  open: boolean
  setOpen: (open: boolean) => void
  data?: EditUserInfoData
}

const initialData: EditUserInfoProps['data'] = {
  firstName: 'Oliver',
  lastName: 'Queen',
  userName: 'oliverQueen',
  billingEmail: 'oliverQueen@gmail.com',
  status: 'active',
  taxId: 'Tax-8894',
  contact: '+ 1 609 933 4422',
  language: ['English'],
  country: 'US',
  blocked: true
}

const BloquearUsuarioDialog = ({ open, setOpen, data }: EditUserInfoProps) => {
  // States
  const [userData, setUserData] = useState<EditUserInfoProps['data']>(data || initialData)
  const { mutate: updateUser, isLoading: loadingUser } = useUpdateUserMutation()
  const handleClose = () => {
    setOpen(false)
    setUserData(data || initialData)
  }
  const handleSubmit = () => {
    updateUser({
      id: data?.id,
      input: { blocked: !data?.blocked }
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
      <DialogTitle variant='h4' className='flex gap-2 flex-col text-start text-bold '>
        {userData?.blocked
          ? 'El usuario actualmente se encuentra bloquado ¿Estás seguro que deseas desbloquear a este usuario?'
          : '¿Estás seguro que deseas bloquear a este usuario administrador?'}

        <Typography component='span' className='flex flex-col text-start'>
          {userData?.blocked
            ? 'Al desbloquear al usuario, se le dará nuevamente acceso a la plataforma y privilegios de administrador.'
            : 'Al bloquear al usuario, se le denegará el acceso a la plataforma y se tomarán medidas para asegurar la integridad y seguridad del sistema. '}
        </Typography>
      </DialogTitle>
      <form onSubmit={e => e.preventDefault()}>
        <DialogActions className='justify-around'>
          {!loadingUser ? (
            <Button variant='tonal' color='secondary' type='reset' onClick={handleClose} fullWidth>
              Cancelar
            </Button>
          ) : null}
          <Button variant='contained' color={data?.blocked ? 'success' : 'error'}  onClick={handleSubmit} type='submit' fullWidth>
            {loadingUser ? <CircularProgress /> : userData?.blocked ? 'Desbloquear' : 'Bloquear'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}

export default BloquearUsuarioDialog
