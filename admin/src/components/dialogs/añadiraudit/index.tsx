'use client'

// React Imports
import { useRef, useState } from 'react'

// MUI Imports
import Grid from '@mui/material/Grid'
import Dialog from '@mui/material/Dialog'
import Button from '@mui/material/Button'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import DialogCloseButton from '../DialogCloseButton'
import CustomTextField from '@/@core/components/mui/TextField'
import { CardContent, CircularProgress, styled, Typography } from '@mui/material'
import { useUpdateProjectImageMutation } from '@/peticiones/projects'
import { toast } from 'react-toastify'

const PreviewContainer = styled('div')(({ theme }) => ({
  display: 'flex',
  gap: theme.spacing(2),
  alignItems: 'center'
}))

const ImageBox = styled('div')(({ theme }) => ({
  width: '150px',
  height: '150px',
  borderRadius: theme.shape.borderRadius,
  backgroundColor: 'background.default',
  border: `1px solid ${theme.palette.divider}`,
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'center',
  overflow: 'hidden'
}))

const FilePreview = styled('img')({
  width: '100%',
  height: '100%',
  objectFit: 'cover'
})

type EditUserInfoData = {
  type: string
  id: string
  data_testidSubir: string
}

type EditUserInfoProps = {
  open: boolean
  setOpen: (open: boolean) => void
  data: EditUserInfoData
}

const AñadirAuditDialog = ({ open, setOpen, data }: EditUserInfoProps) => {
  const [file, setFile] = useState<File | null>(null)
  const [linkVideo, setLinkVideo] = useState<string>('')
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const { mutate: updateImage, isLoading: updatingImage } = useUpdateProjectImageMutation()
  const handleClose = () => {
    setOpen(false)
    setFile(null)
    setLinkVideo('')
  }
  const MAX_IMAGE_SIZE_MB = 5
  const MAX_IMAGE_SIZE_BYTES = MAX_IMAGE_SIZE_MB * 1024 * 1024
  const SUPPORTED_IMAGE_FORMATS = ['image/jpeg', 'image/png']

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0]

    if (selectedFile) {
      // Validar tamaño
      if (selectedFile.size > MAX_IMAGE_SIZE_BYTES) {
        toast.error(`El tamaño de la imagen no debe superar los ${MAX_IMAGE_SIZE_MB} MB.`)
        return
      }

      // Validar formato
      if (!SUPPORTED_IMAGE_FORMATS.includes(selectedFile.type)) {
        toast.error('Solo se permiten imágenes en formato JPG o PNG.')
        return
      }

      // Si pasa las validaciones, actualizar el archivo y limpiar errores
      setFile(selectedFile)
    }
  }

  const handleUploadClick = async () => {
    const urlRegex = /^(https?:\/\/)?([\w-]+\.)+[\w-]+(\/[\w-]*)*\/?$/
    if (!linkVideo.trim()) {
      toast.error('El link del audit es obligatorio.')
      return
    }

    if (linkVideo.length > 64) {
      toast.error('El link del audit no debe exceder los 64 caracteres.')
      return
    }
    if (!urlRegex.test(linkVideo)) {
      toast.error('El link del audit no es válido.')
      return
    }
    if (!file) {
      toast.error('Por favor, selecciona una imagen para subir.')
      return
    }

    const formData: FormData = new FormData()
    formData.append('auditData', JSON.stringify({ link: linkVideo }))
    formData.append('auditImage', file)

    try {
      await updateImage(
        {
          id: data?.id,
          data: formData,
          type: data?.type
        },
        {
          onSuccess: () => {
            handleClose()
          }
        }
      )
    } catch (error) {
      console.error('Error al actualizar la imagen:', error)
      toast.error('Hubo un error al actualizar la imagen.')
    }
  }

  return (
    <Dialog
      fullWidth
      open={open}
      onClose={handleClose}
      maxWidth='sm'
      scroll='body'
      sx={{ '& .MuiDialog-paper': { overflow: 'visible' } }}
    >
      <DialogCloseButton onClick={() => setOpen(false)} disableRipple>
        <i className='tabler-x' />
      </DialogCloseButton>
      <DialogContent className='overflow-visible pbs-0 sm:pli-16'>
        <Grid container spacing={5}>
          <Grid item xs={12}>
            <Typography variant='h6' fontWeight='bold' sx={{ alignSelf: 'start', marginTop: 5 }}>
              {'Añadir Audit'}
            </Typography>
            <CardContent>
              <PreviewContainer style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start' }}>
                <ImageBox>
                  {file ? (
                    <FilePreview src={file ? URL.createObjectURL(file) : ''} alt='Preview' />
                  ) : (
                    <Typography color='text.disabled'>Sin imagen</Typography>
                  )}
                </ImageBox>

                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    flex: 1,
                    minWidth: '100px'
                  }}
                >
                  <Button variant='contained' onClick={() => fileInputRef.current?.click()} disabled={updatingImage}>
                    {updatingImage ? <CircularProgress size={24} color='inherit' /> : 'Subir Foto'}
                  </Button>

                  <Typography
                    variant='body2'
                    color='textSecondary'
                    style={{
                      marginTop: '8px',
                      wordWrap: 'break-word',
                      textAlign: 'center'
                    }}
                  >
                    {'Se permiten archivos JPG o PNG. Tamaño Max de 5 MB'}
                  </Typography>
                </div>
              </PreviewContainer>

              {/* Input de archivo oculto */}
              <input
                ref={fileInputRef}
                data-testid='subir-imagen-audits'
                type='file'
                accept='image/*'
                style={{ display: 'none' }}
                onChange={handleFileChange}
              />
            </CardContent>
          </Grid>

          <Grid item xs={12}>
            <CustomTextField
              fullWidth
              label='Link de página web de la empresa'
              inputProps={{
                'data-testid': 'adicionar-link',
                maxLength: 64
              }}
              onChange={e => setLinkVideo(e.target.value)}
              value={linkVideo}
            />
          </Grid>
        </Grid>
      </DialogContent>
      <DialogActions className='justify-start pbs-0 sm:pbe-16 sm:pli-16'>
        <>
          <Button
            variant='contained'
            data-testid={data?.data_testidSubir}
            onClick={handleUploadClick}
            disabled={updatingImage}
          >
            {updatingImage ? <CircularProgress color='inherit' /> : 'Guardar'}
          </Button>
          <Button variant='outlined' color='error' onClick={handleClose} disabled={updatingImage}>
            Cancelar
          </Button>
        </>
      </DialogActions>
    </Dialog>
  )
}

export default AñadirAuditDialog
