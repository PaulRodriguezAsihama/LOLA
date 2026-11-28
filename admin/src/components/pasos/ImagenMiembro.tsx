'use client'

// React Imports
import { useRef, useState } from 'react'

import CardContent from '@mui/material/CardContent'
import Button from '@mui/material/Button'

import Typography from '@mui/material/Typography'
import { styled } from '@mui/material/styles'
// import type { BoxProps } from '@mui/material/Box'

// Styled Component Imports
// import AppReactDropzone from '@/libs/styles/AppReactDropzone'
import { useUpdateCompanyImageMutation } from '@/peticiones/company'
import { toast } from 'react-toastify'
type CompanyImageProps = {
  labelName: string
  subtitle?: string
  type?: string
  id?: string
}
// type FileProp = {
//   name: string
//   type: string
//   size: number
// }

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

// Styled Dropzone Component
// const Dropzone = styled(AppReactDropzone)<BoxProps>(({ theme }) => ({
//   '& .dropzone': {
//     minHeight: 'unset',
//     padding: theme.spacing(12),
//     [theme.breakpoints.down('sm')]: {
//       paddingInline: theme.spacing(5)
//     },
//     '&+.MuiList-root .MuiListItem-root .file-name': {
//       fontWeight: theme.typography.body1.fontWeight
//     }
//   }
// }))

const MemberImage = ({
  labelName,
  subtitle = 'Permitidos archivos JPG, PNG. Tamaño Prom. de 850×700 px, Tamaño Máx de 5 MB.',
  type,
  id
}: CompanyImageProps) => {
  // States
  const [file, setFile] = useState<File | null>(null)
  const {
    mutate: updateImage
    // isLoading: updatingImage
  } = useUpdateCompanyImageMutation()
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const MAX_IMAGE_SIZE_MB = 5
  const MAX_IMAGE_SIZE_BYTES = MAX_IMAGE_SIZE_MB * 1024 * 1024
  // Hooks

  const handleImageUpdate = async (selectedFile: File) => {
    if (selectedFile.size > MAX_IMAGE_SIZE_BYTES) {
      toast.error(`El tamaño de la imagen no debe superar los ${MAX_IMAGE_SIZE_MB} MB.`)
      return
    }

    const formData: FormData = new FormData()
    formData.append('hola', selectedFile)

    try {
      await updateImage({
        id: id,
        data: formData,
        type: type
      })
    } catch (error) {
      console.error('Error al actualizar la imagen:', error)
      toast.error('Hubo un error al actualizar la imagen.')
    }
  }

  // const renderFilePreview = (file: FileProp) => {
  //   if (file.type.startsWith('image')) {
  //     return <img width={38} height={38} alt={file.name} src={URL.createObjectURL(file as any)} />
  //   } else {
  //     return <i className='tabler-file-description' />
  //   }
  // }

  const handleRemoveFile = () => {
    setFile(null)
  }

  const handleUploadClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click()
    }
  }

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0]
    if (selectedFile) {
      setFile(selectedFile)
      await handleImageUpdate(selectedFile)
    }
  }

  return (
    <div style={{ marginLeft: 6 }}>
      <Typography variant='h6' fontWeight='bold' sx={{ alignSelf: 'start', marginTop: 2 }}>
        {labelName}
      </Typography>
      <CardContent>
        <PreviewContainer style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start' }}>
          {/* Columna izquierda: Imagen */}
          <ImageBox>
            {file ? (
              <FilePreview src={URL.createObjectURL(file)} alt='Preview' />
            ) : (
              <Typography color='text.disabled'>Sin imagen</Typography>
            )}
          </ImageBox>

          <div style={{ flex: '1', display: 'flex', flexDirection: 'column', marginLeft: '16px' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '8px' }}>
              <Button variant='contained' onClick={handleUploadClick}>
                Subir Foto
              </Button>
              <Button variant='outlined' color='error' onClick={handleRemoveFile} disabled={!file}>
                Eliminar
              </Button>
            </div>
            <Typography variant='body2' color='textSecondary' style={{ marginTop: '8px', flexShrink: 0 }}>
              {subtitle}
            </Typography>
          </div>
        </PreviewContainer>

        {/* Input de archivo oculto */}
        <input
          ref={fileInputRef}
          type='file'
          accept='image/*'
          style={{ display: 'none' }}
          onChange={handleFileChange}
        />
      </CardContent>
    </div>
  )
}

export default MemberImage
