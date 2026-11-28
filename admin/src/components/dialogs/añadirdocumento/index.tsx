'use client'

// React Imports
import { useEffect, useRef, useState } from 'react'

// MUI Imports
import Grid from '@mui/material/Grid'
import Dialog from '@mui/material/Dialog'
import Button from '@mui/material/Button'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
// import Typography from '@mui/material/Typography'

// Component Imports
import DialogCloseButton from '../DialogCloseButton'
import CustomTextField from '@core/components/mui/TextField'
import { useUpdateProjectImageMutation } from '@/peticiones/projects'
import { toast } from 'react-toastify'
import { CircularProgress } from '@mui/material'
// import OpenDialogOnElementClick from '../OpenDialogOnElementClick'
// import OtorgarVerificacionUsuarioDialog from '../otorgar-verificacion'
// import DenegarVerificacionUsuarioDialog from '../denegar-verificacion'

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

const AñadirDocumentoDialog = ({ open, setOpen, data }: EditUserInfoProps) => {
  const [documentTitle, setDocumentTitle] = useState<string>('')
  const [fileName, setFileName] = useState<string | null>(null)
  const { mutate: updateProject, isLoading: updatingProject } = useUpdateProjectImageMutation()
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const MAX_IMAGE_SIZE_MB = 5
  const MAX_IMAGE_SIZE_BYTES = MAX_IMAGE_SIZE_MB * 1024 * 1024

  const handleClose = () => {
    setOpen(false)
    setDocumentTitle('')
    setFileName(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0]
    if (selectedFile) {
      if (selectedFile.size > MAX_IMAGE_SIZE_BYTES) {
        toast.error(`El tamaño del documento no debe superar los ${MAX_IMAGE_SIZE_MB} MB.`)
        return
      }
      setFileName(selectedFile.name)
    }
  }
  useEffect(() => {
    if (!open) {
      setDocumentTitle('')
      setFileName(null)
    }
  }, [open])

  const handleUploadClick = async () => {
    if (!documentTitle.trim()) {
      toast.error('El título del documento es obligatorio.')
      return
    }

    if (documentTitle.length > 64) {
      toast.error('El título del documento no debe exceder los 64 caracteres.')
      return
    }

    if (!fileName) {
      toast.error('Debe seleccionar un archivo antes de guardar.')
      return
    }

    const selectedFile = fileInputRef.current?.files?.[0]
    if (selectedFile) {
      const formData = new FormData()
      formData.append('description', documentTitle)
      formData.append(data.type, selectedFile)

      try {
        await updateProject(
          {
            id: data.id,
            data: formData,
            type: data.type
          },
          {
            onSuccess: () => {
              toast.success('Documento subido correctamente.')
              handleClose()
            },
            onError: () => {
              toast.error('Hubo un error al cargar el archivo.')
            }
          }
        )
      } catch (error) {
        console.error('Error al subir el archivo:', error)
        toast.error('Hubo un error al subir el archivo.')
      }
    }
  }

  const handleRemoveFile = () => {
    setFileName(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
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
      <DialogTitle variant='h4' className='flex gap-2 flex-col text-start text-bold sm:pbs-16 sm:pbe-6 sm:pli-16'>
        Documento adicional
      </DialogTitle>

      <DialogContent className='overflow-visible pbs-0 sm:pli-16'>
        <Grid container spacing={5}>
          <Grid item xs={12}>
            <CustomTextField
              fullWidth
              label='Título del documento'
              value={documentTitle}
              inputProps={{
                'data-testid': 'adiciona-documento-titulo',
                maxLength: 64
              }}
              onChange={e => setDocumentTitle(e.target.value)}
            />
          </Grid>
          <Grid item xs={12}>
            <Button variant='contained' onClick={() => fileInputRef.current?.click()}>
              Subir Archivo
            </Button>
            <input
              ref={fileInputRef}
              data-testid={data.data_testidSubir}
              type='file'
              accept='.pdf,.doc,.docx,.xls,.xlsx,.dwg,.dxf,.dwf,.png,.jpeg,.jpg'
              style={{ display: 'none' }}
              onChange={handleFileChange}
            />
            {fileName && (
              <div style={{ marginTop: '8px', display: 'flex', alignItems: 'center' }}>
                <p style={{ fontSize: '14px', marginRight: '8px' }}>Archivo seleccionado: {fileName}</p>
                <i
                  className='tabler-square-rounded-letter-x'
                  style={{ fontSize: '20px', color: 'error.main', cursor: 'pointer' }}
                  onClick={handleRemoveFile}
                />
              </div>
            )}
          </Grid>
        </Grid>
      </DialogContent>
      <DialogActions className='justify-end pbs-0 sm:pbe-16 sm:pli-16'>
        <>
          <Button
            variant='contained'
            data-testid='guardar-archivo-documento-adicional'
            onClick={handleUploadClick}
            disabled={updatingProject}
          >
            {updatingProject ? <CircularProgress color='inherit' /> : 'Guardar'}
          </Button>
          <Button
            variant='outlined'
            color='error'
            onClick={handleClose}
            disabled={updatingProject}
            data-testid='cancelar-archivo-documento-adicional'
          >
            Cancelar
          </Button>
        </>
      </DialogActions>
    </Dialog>
  )
}

export default AñadirDocumentoDialog
