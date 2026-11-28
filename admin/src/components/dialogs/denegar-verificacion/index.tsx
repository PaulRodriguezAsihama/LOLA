'use client'

// React Imports
import { useState } from 'react'

// MUI Imports
import Dialog from '@mui/material/Dialog'
import Button from '@mui/material/Button'
import DialogTitle from '@mui/material/DialogTitle'
import DialogActions from '@mui/material/DialogActions'
import Typography from '@mui/material/Typography'
// import Chip from '@mui/material/Chip'
// import Grid from '@mui/material/Grid'
// import DialogContent from '@mui/material/DialogContent'
// import MenuItem from '@mui/material/MenuItem'
// import Switch from '@mui/material/Switch'
// import { FormControlLabel } from '@mui/material'

// Component Imports
import DialogCloseButton from '../DialogCloseButton'
import CustomTextField from '@core/components/mui/TextField'
import { useUpdateUserVerifyMutation } from '@/peticiones/user'
import { CircularProgress } from '@mui/material'
import { toast } from 'react-toastify'
// import { Controller } from 'react-hook-form'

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

const DenegarVerificacionUsuarioDialog = ({ open, setOpen, data }: EditUserInfoProps) => {
  // States
  const [comment, setComment] = useState<any>('')
  const { mutate: updateUser, isLoading: loadingUser } = useUpdateUserVerifyMutation()

  const handleClose = () => {
    setOpen(false)
  }

  const handleSubmit = () => {
    const trimmedComment = comment.trim()

    if (!trimmedComment) {
      toast.error('El mensaje es obligatorio. Por favor, ingrese una razón.')
      return
    }

    if (trimmedComment.length > 255) {
      toast.error('El mensaje no puede tener más de 255 caracteres.')
      return
    }
    updateUser({
      id: data?.id,
      input: { accepted: false, comment }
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
        Denegar verificación
        <Typography component='span' className='flex flex-col text-start mb-1'>
          ¿Estás seguro de que quieres denegar la verificación a este usuario?
        </Typography>
        <CustomTextField
          rows={4}
          fullWidth
          multiline
          label='Ingrese la razón para denegar la verificación'
          value={comment}
          onChange={e => setComment(e.target.value)}
        />
      </DialogTitle>
      <form onSubmit={e => e.preventDefault()}>
        <DialogActions className='justify-around'>
          {!loadingUser ? (
            <Button variant='tonal' color='secondary' type='reset' onClick={handleClose} fullWidth>
              Cancelar
            </Button>
          ) : null}
          <Button variant='contained' color='error' onClick={handleSubmit} type='submit' fullWidth>
            {loadingUser ? <CircularProgress /> : 'Denegar'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}

export default DenegarVerificacionUsuarioDialog
