'use client'

// React Imports
import { useEffect, useState } from 'react'

// MUI Imports
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'

// Component Imports
import DialogCloseButton from '../DialogCloseButton'
import GoogleMapForm from '@/components/google-map/Google_map_form'

// type EditUserInfoData = {
//   name?: string
//   lastName?: string
//   userName?: string
//   billingEmail?: string
//   status?: string
//   homeAddress?: string
//   phone?: string
//   language?: string[]
//   region?: string
//   useAsBillingAddress?: boolean
//   identityRequests?: any
//   country?: any
// }

type EditUserInfoProps = {
  open: boolean
  setOpen: (open: boolean) => void
  data?: any
}

const AñadirMapaDialog = ({ open, setOpen, data }: EditUserInfoProps) => {
  // States
  const [userData, setUserData] = useState<EditUserInfoProps['data']>(data)

  useEffect(() => {
    if (data) {
      setUserData(data)
    }
  }, [data])

  const handleClose = () => {
    setOpen(false)
    setUserData(data)
  }

  return (
    <Dialog
      fullWidth
      open={open}
      onClose={handleClose}
      maxWidth='md'
      scroll='body'
      sx={{ '& .MuiDialog-paper': { overflow: 'visible' } }}
    >
      <DialogCloseButton onClick={() => setOpen(false)} disableRipple>
        <i data-testid='cerrar-modal-ubicacion' className='tabler-x' />
      </DialogCloseButton>
      <DialogTitle variant='h4' className='flex gap-2 flex-col text-start text-bold sm:pbs-16 sm:pbe-6 sm:pli-16'>
        Seleccionar una ubicación
        {/* <Typography component='span' className='flex flex-col text-start'>
          Verifica cuidadosamente la información y toma las acciones correspondientes seún las políticas de verificación
          establecidas.
        </Typography> */}
      </DialogTitle>
      <form onSubmit={e => e.preventDefault()}>
        <DialogContent className='overflow-visible pbs-0 sm:pli-16'>
          <div>
            <GoogleMapForm id={userData?.id} locations={userData?.location?.[0]} company={userData?.company} />
          </div>
        </DialogContent>
      </form>
    </Dialog>
  )
}

export default AñadirMapaDialog
