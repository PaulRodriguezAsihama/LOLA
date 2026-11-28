'use client'

// React Imports
import { useEffect, useState } from 'react'

// MUI Imports
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'

// Component Imports
import DialogCloseButton from '../DialogCloseButton'
// import GoogleMapForm from '@/components/google-map/Google_map_form'
import { FormControlLabel, Grid, Radio, RadioGroup, Typography } from '@mui/material'
import { useUpdateProjectMutation } from '@/peticiones/projects'
import { toast } from 'react-toastify'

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
type Font = {
  id: string
  name: string
}
type EditUserInfoProps = {
  open: boolean
  setOpen: (open: boolean) => void
  data?: Font[]
  id: string
  fontId?: string
}

const SeleccionarLetrasDialog = ({ open, setOpen, data, id, fontId }: EditUserInfoProps) => {
  const [selectedFont, setSelectedFont] = useState<string | null>(fontId || null)
  const { mutate: updateProject } = useUpdateProjectMutation()

  useEffect(() => {
    if (fontId) setSelectedFont(fontId)
  }, [fontId])

  const handleClose = () => {
    setOpen(false)
    // setUserData(data)
    setSelectedFont(fontId || null)
  }

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const newFontId = event.target.value

    setSelectedFont(newFontId)

    updateProject(
      { id: id, fontId: newFontId },
      {
        onSuccess: () => {},
        onError: () => {
          toast.error('Error al actualizar el tipo de texto')
        }
      }
    )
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
      <DialogCloseButton onClick={handleClose} disableRipple>
        <i data-testid='cerrar-modal-tipoLetra' className='tabler-x' />
      </DialogCloseButton>
      <DialogTitle
        variant='h4'
        className='flex gap-2 flex-col text-start text-bold sm:pbs-16 sm:pbe-6 sm:pli-16 text-primary'
      >
        Seleccionar el tipo de letra
        {/* <Typography component='span' className='flex flex-col text-start'>
          Verifica cuidadosamente la información y toma las acciones correspondientes seún las políticas de verificación
          establecidas.
        </Typography> */}
      </DialogTitle>
      <form onSubmit={e => e.preventDefault()}>
        <DialogContent className='overflow-visible pbs-0 sm:pli-16'>
          <RadioGroup value={selectedFont} onChange={handleChange} data-testid='palette-radio-group'>
            {data?.map(font => (
              <Grid container alignItems='center' spacing={1} key={font.id} sx={{ marginBottom: 1 }}>
                <Grid item xs={9}>
                  <Typography
                    sx={{
                      fontSize: 16,
                      fontWeight: 'bold',
                      fontFamily: font.name
                    }}
                  >
                    {font.name}
                  </Typography>
                </Grid>
                <Grid item>
                  <FormControlLabel
                    value={font.id}
                    control={<Radio />}
                    label=''
                    sx={{
                      marginLeft: -0.5
                    }}
                  />
                </Grid>
              </Grid>
            ))}
          </RadioGroup>
        </DialogContent>
      </form>
    </Dialog>
  )
}

export default SeleccionarLetrasDialog
