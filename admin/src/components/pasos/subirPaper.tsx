'use client'

// React Imports
import { useRef, useState } from 'react'
import Button from '@mui/material/Button'

import { toast } from 'react-toastify'
import { CircularProgress } from '@mui/material'
import { useDeleteProjectImageMutation, useUpdateProjectImageMutation } from '@/peticiones/projects'
// import { companyFileStorages } from '@/types/types'
type ProjectDocProps = {
  labelName?: string
  subtitle?: string
  type?: any
  id?: string
  values?: any
  readOnly?: boolean
  data_testidSubir?: string
}
// type FileProp = {
//   name: string
//   type: string
//   size: number
// }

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

const PaperProject = ({ type, id, values, data_testidSubir, readOnly }: ProjectDocProps) => {
  const [fileName, setFileName] = useState(values?.fileStorage?.originalName || null)
  const [fileLink, setFileLink] = useState(values?.fileStorage?.linkFile || null)

  const { mutate: updateProject, isLoading: updatingProject } = useUpdateProjectImageMutation()
  const {
    mutate: deleteProject
    //  isLoading: deletingProject
  } = useDeleteProjectImageMutation()
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const MAX_IMAGE_SIZE_MB = 5
  const MAX_IMAGE_SIZE_BYTES = MAX_IMAGE_SIZE_MB * 1024 * 1024

  const handleFileUpdate = async (selectedFile: File) => {
    if (selectedFile.size > MAX_IMAGE_SIZE_BYTES) {
      toast.error(`El tamaño del documento no debe superar los ${MAX_IMAGE_SIZE_MB} MB.`)
      return
    }

    const formData: FormData = new FormData()
    formData.append(type, selectedFile)

    try {
      await updateProject(
        {
          id: id,
          data: formData,
          type: type
        },
        {
          onSuccess: (response: any) => {
            setFileName(response?.originalName || selectedFile.name)
            setFileLink(response?.linkFile)
          },
          onError: () => {
            toast.error('Hubo un error al cargar el archivo.')
          }
        }
      )
    } catch (error) {
      console.error('Error al actualizar el archivo:', error)
      toast.error('Hubo un error al actualizar el archivo.')
    }
  }

  const handleUploadClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click()
    }
  }

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0]
    if (selectedFile) {
      await handleFileUpdate(selectedFile)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  // const handleFilePreview = () => {
  //   if (preloadedFile) {
  //     window.open(preloadedFile, '_blank')
  //   }
  // }
  const handleRemoveFile = () => {
    setFileName(null)
    setFileLink(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', alignItems: 'center' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        {fileLink && fileName ? (
          <>
            <i
              className='tabler-file-type-pdf'
              style={{
                fontSize: '24px',
                color: 'primary.main'
              }}
            />
            <a
              href={fileLink}
              target='_blank'
              rel='noopener noreferrer'
              style={{
                textDecoration: 'none',
                color: 'primary.main',
                fontWeight: 'bold',
                fontSize: '16px'
              }}
            >
              {fileName}
            </a>
            <Button
              disabled={readOnly}
              onClick={() => {
                if (fileLink) {
                  deleteProject(
                    { id, type },
                    {
                      onSuccess: () => {
                        handleRemoveFile()
                      },
                      onError: error => {
                        console.error('Error al eliminar la imagen:', error)
                        toast.error('Hubo un error al eliminar la imagen.')
                      }
                    }
                  )
                } else {
                  handleRemoveFile()
                }
              }}
              style={{ minWidth: 'unset', padding: '0' }}
            >
              <i className='tabler-square-rounded-letter-x' style={{ fontSize: '34px', color: 'error.main' }} />
            </Button>
          </>
        ) : null}
      </div>
      <div>
        <Button
          variant='contained'
          onClick={handleUploadClick}
          disabled={updatingProject || readOnly}
          style={{ width: '100%' }}
        >
          {updatingProject ? (
            <CircularProgress color='inherit' />
          ) : fileLink ? (
            'Actualizar Archivo'
          ) : (
            'Subir Archivo PDF'
          )}
        </Button>

        {/* Input de archivo oculto */}
        <input
          ref={fileInputRef}
          data-testid={data_testidSubir}
          type='file'
          accept='.pdf'
          style={{ display: 'none' }}
          onChange={handleFileChange}
        />
      </div>
    </div>
  )
}

export default PaperProject
