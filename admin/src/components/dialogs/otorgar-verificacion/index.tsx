'use client'

// React Imports

// MUI Imports
import Dialog from '@mui/material/Dialog'
import Button from '@mui/material/Button'
import DialogTitle from '@mui/material/DialogTitle'
import DialogActions from '@mui/material/DialogActions'
import Typography from '@mui/material/Typography'
// import DialogContent from '@mui/material/DialogContent'
// import Chip from '@mui/material/Chip'
// import MenuItem from '@mui/material/MenuItem'
// import Grid from '@mui/material/Grid'
// import Switch from '@mui/material/Switch'
// import { FormControlLabel } from '@mui/material'

// Component Imports
import DialogCloseButton from '../DialogCloseButton'
import { useUpdateUserVerifyMutation } from '@/peticiones/user'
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
  id?: any
}

type EditUserInfoProps = {
  open: boolean
  setOpen: (open: boolean) => void
  data?: EditUserInfoData
}


const OtorgarVerificacionUsuarioDialog = ({ open, setOpen, data }: EditUserInfoProps) => {
  // States

  const { mutate: updateUser, isLoading: loadingUser } = useUpdateUserVerifyMutation()

  const handleClose = () => {
    setOpen(false)
  }

  const handleSubmit = () => {
    updateUser({
      id: data?.id,
      input: { accepted: true }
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
        Confirmación de Verificación
        <Typography component='span' className='flex flex-col text-start'>
          ¿Estás seguro de que quieres otorgar la verificación a este usuario?
        </Typography>
      </DialogTitle>
      <form onSubmit={e => e.preventDefault()}>
        <DialogActions className='justify-around'>
          {!loadingUser ? (
            <Button variant='tonal' color='secondary' type='reset' onClick={handleClose} fullWidth>
              Cancelar
            </Button>
          ) : null}

          <Button variant='contained' color='success' onClick={handleSubmit} type='submit' fullWidth>
            {loadingUser ? <CircularProgress /> : 'Confirmar'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}

export default OtorgarVerificacionUsuarioDialog
