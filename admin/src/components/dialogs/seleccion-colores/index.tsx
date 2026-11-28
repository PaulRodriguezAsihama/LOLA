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
import { Box, FormControlLabel, Grid, Radio, RadioGroup } from '@mui/material'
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
type Palette = {
  id: string
  primary: string
  secondary: string
  tertiary: string
  quaternary: string
  sections: string
  backgrounds: string
}
type EditUserInfoProps = {
  open: boolean
  setOpen: (open: boolean) => void
  data?: Palette[]
  id: string
  colorId?: string
}

const SeleccionarColorDialog = ({ open, setOpen, data, id, colorId }: EditUserInfoProps) => {
  // States
  // const [userData, setUserData] = useState<EditUserInfoProps['data']>(data)
  const [selectedPalette, setSelectedPalette] = useState<string | null>(colorId || null)
  const { mutate: updateProject } = useUpdateProjectMutation()

  useEffect(() => {
    if (colorId) setSelectedPalette(colorId)
  }, [colorId])

  const handleClose = () => {
    setOpen(false)
    // setUserData(data)
    setSelectedPalette(colorId || null)
  }

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const newPaletteId = event.target.value

    setSelectedPalette(newPaletteId)

    updateProject(
      { id: id, colorPaletteId: newPaletteId },
      {
        onSuccess: () => {},
        onError: () => {
          toast.error('Error al actualizar el color')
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
        <i data-testid='cerrar-modal-paletaColor' className='tabler-x' />
      </DialogCloseButton>
      <DialogTitle
        variant='h4'
        className='flex gap-2 flex-col text-start text-bold sm:pbs-16 sm:pbe-6 sm:pli-16 text-primary'
      >
        Seleccionar una paleta de color
        {/* <Typography component='span' className='flex flex-col text-start'>
          Verifica cuidadosamente la información y toma las acciones correspondientes seún las políticas de verificación
          establecidas.
        </Typography> */}
      </DialogTitle>
      <form onSubmit={e => e.preventDefault()}>
        <DialogContent className='overflow-visible pbs-0 sm:pli-16'>
          <RadioGroup value={selectedPalette} onChange={handleChange} data-testid='palette-radio-group'>
            {data?.map(palette => (
              <Grid container alignItems='center' spacing={1} key={palette.id} sx={{ marginBottom: 1 }}>
                <Grid item xs={9}>
                  <Box
                    sx={{
                      display: 'flex',
                      gap: 0.25,
                      justifyContent: 'flex-start'
                    }}
                  >
                    <Box
                      sx={{
                        backgroundColor: palette.sections,
                        width: 16,
                        height: 16,
                        borderRadius: '4px'
                      }}
                    />
                    <Box
                      sx={{
                        backgroundColor: palette.backgrounds,
                        width: 16,
                        height: 16,
                        borderRadius: '4px'
                      }}
                    />
                    <Box
                      sx={{
                        backgroundColor: palette.primary,
                        width: 16,
                        height: 16,
                        borderRadius: '4px'
                      }}
                    />
                    <Box
                      sx={{
                        backgroundColor: palette.secondary,
                        width: 16,
                        height: 16,
                        borderRadius: '4px'
                      }}
                    />
                    <Box
                      sx={{
                        backgroundColor: palette.tertiary,
                        width: 16,
                        height: 16,
                        borderRadius: '4px'
                      }}
                    />
                    <Box
                      sx={{
                        backgroundColor: palette.quaternary,
                        width: 16,
                        height: 16,
                        borderRadius: '4px'
                      }}
                    />
                  </Box>
                </Grid>
                <Grid item>
                  <FormControlLabel
                    value={palette.id}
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

export default SeleccionarColorDialog
