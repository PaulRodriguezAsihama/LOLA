'use client'

// React Imports
import { useState } from 'react'

import { useStoredImage } from '@/hooks/useStoredImage'

// MUI Imports
import Grid from '@mui/material/Grid'
import Dialog from '@mui/material/Dialog'
import Button from '@mui/material/Button'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import Typography from '@mui/material/Typography'

// Component Imports
import DialogCloseButton from '../DialogCloseButton'
import CustomTextField from '@core/components/mui/TextField'
import OpenDialogOnElementClick from '../OpenDialogOnElementClick'
import OtorgarVerificacionUsuarioDialog from '../otorgar-verificacion'
import DenegarVerificacionUsuarioDialog from '../denegar-verificacion'

type EditUserInfoData = {
  name?: string
  lastName?: string
  userName?: string
  billingEmail?: string
  status?: string
  homeAddress?: string
  phone?: string
  language?: string[]
  region?: string
  useAsBillingAddress?: boolean
  identityRequests?: any
  country?: any
}

type EditUserInfoProps = {
  open: boolean
  setOpen: (open: boolean) => void
  data?: EditUserInfoData
}

const VerificarUsuarioDialog = ({ open, setOpen, data }: EditUserInfoProps) => {
  // States
  const [userData, setUserData] = useState<EditUserInfoProps['data']>(data)
  const frontDocument = userData?.identityRequests?.[0]?.identityFiles?.find(
    (file: any) => file?.tag === 'frontDocument' || file?.tag === 'front-document'
  )?.fileStorage?.linkFile
  const backDocument = userData?.identityRequests?.[0]?.identityFiles?.find(
    (file: any) => file?.tag === 'backDocument' || file?.tag === 'back-document'
  )?.fileStorage?.linkFile

  const selfie = userData?.identityRequests?.[0]?.identityFiles?.find((file: any) => file?.tag === 'selfie')
    ?.fileStorage?.linkFile
  const frontImage = useStoredImage(frontDocument, open)
  const backImage = useStoredImage(backDocument, open)
  const selfieImage = useStoredImage(selfie, open)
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
        <i className='tabler-x' />
      </DialogCloseButton>
      <DialogTitle variant='h4' className='flex gap-2 flex-col text-start text-bold sm:pbs-16 sm:pbe-6 sm:pli-16'>
        Detalles del Usuario
        <Typography component='span' className='flex flex-col text-start'>
          Verifica cuidadosamente la información y toma las acciones correspondientes seún las políticas de verificación
          establecidas.
        </Typography>
      </DialogTitle>
      <form onSubmit={e => e.preventDefault()}>
        <DialogContent className='overflow-visible pbs-0 sm:pli-16'>
          <Grid container spacing={5}>
            <Grid item xs={12} sm={4} container direction='column' spacing={3}>
              <Grid item>
                <Typography component='span' className='text-start w-full'>
                  Documento de identidad
                </Typography>
                {frontImage && (
                  <img
                    className='w-full max-w-xs h-auto max-h-48 rounded-md object-contain'
                    src={frontImage}
                    alt='Documento'
                    onError={e => {
                      e.currentTarget.style.display = 'none'
                    }}
                  />
                )}
              </Grid>
              <Grid item>
                <Typography component='span' className='text-start w-full'>
                  Selfie
                </Typography>
                {selfieImage && (
                  <img
                    className='w-full max-w-xs h-auto max-h-48 rounded-md object-contain'
                    src={selfieImage}
                    alt='Selfie'
                    onError={e => {
                      e.currentTarget.style.display = 'none'
                    }}
                  />
                )}
              </Grid>
              <Grid item>
                <Typography component='span' className='text-start w-full'>
                  Documento de identidad (reverso)
                </Typography>
                {backImage && (
                  <img
                    className='w-full max-w-xs h-auto max-h-48 rounded-md object-contain'
                    src={backImage}
                    alt='Documento-reverso'
                    onError={e => {
                      e.currentTarget.style.display = 'none'
                    }}
                  />
                )}
              </Grid>
            </Grid>

            <Grid item xs={12} sm={8} container alignItems='center' justifyContent='center'>
              <Grid container spacing={3}>
                <Grid item xs={12} sm={6}>
                  <CustomTextField fullWidth label='Nombre' value={userData?.name} readOnly />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <CustomTextField fullWidth label='Apellidos' value={userData?.lastName} readOnly />
                </Grid>
                <Grid item xs={12}>
                  <CustomTextField
                    fullWidth
                    label='Número del documento de identidad'
                    value={userData?.identityRequests?.[0].documentNumber}
                    readOnly
                  />
                </Grid>
                <Grid item xs={12}>
                  <CustomTextField fullWidth label='Dirección de domicilio' value={userData?.homeAddress} readOnly />
                </Grid>

                <Grid item xs={12} sm={6}>
                  <CustomTextField fullWidth label='País' value={userData?.country?.name} readOnly />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <CustomTextField fullWidth label='Región' value={userData?.region} readOnly />
                </Grid>
                <Grid item xs={12}>
                  <CustomTextField fullWidth label='Número de contacto' value={userData?.phone} readOnly />
                </Grid>
              </Grid>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions className='justify-end pbs-0 sm:pbe-16 sm:pli-16'>
          {userData?.identityRequests?.[0].state === 'pending' ? (
            <>
              <OpenDialogOnElementClick
                element={Button}
                elementProps={{
                  variant: 'tonal',
                  color: 'secondary',
                  children: 'Denegar verificación',
                  'aria-label': 'Denegar verificacion del Usuario'
                }}
                dialog={DenegarVerificacionUsuarioDialog}
                dialogProps={{ data }}
              />
              <OpenDialogOnElementClick
                element={Button}
                elementProps={{
                  variant: 'contained',
                  color: 'primary',
                  children: 'Otorgar Verificación',
                  'aria-label': 'Otorgar verificacion del Usuario'
                }}
                dialog={OtorgarVerificacionUsuarioDialog}
                dialogProps={{ data }}
              />
            </>
          ) : null}
        </DialogActions>
      </form>
    </Dialog>
  )
}

export default VerificarUsuarioDialog
