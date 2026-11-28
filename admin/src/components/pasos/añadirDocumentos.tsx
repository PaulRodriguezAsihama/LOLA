'use client'

import Button from '@mui/material/Button'

import { Typography } from '@mui/material'
import { useDeleteProjectDocumentMutation } from '@/peticiones/projects'
import OpenDialogOnElementClick from '../dialogs/OpenDialogOnElementClick'
import AñadirDocumentoDialog from '../dialogs/añadirdocumento'
// import { companyFileStorages } from '@/types/types'
type ProjectDocProps = {
  labelName?: string
  subtitle?: string
  type?: any
  id?: string
  values?: any
  readOnly?: boolean
  data_testidSubir?: string
  data_testidEliminar?: string
  data_testidAbrir?: string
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

const AdicionarDocumentos = ({
  type,
  id,
  values,
  data_testidSubir,
  data_testidAbrir,
  data_testidEliminar,
  readOnly
}: ProjectDocProps) => {
  const { mutate: deleteDocument, isLoading: deletingDocument } = useDeleteProjectDocumentMutation()

  const handleDelete = (iddoc: string) => {
    deleteDocument({ id, type, iddoc })
  }
  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <Typography variant='h6' color='primary'>
          Documentos adicionales del proyecto
        </Typography>
        <OpenDialogOnElementClick
          element={Button}
          disableButton={readOnly}
          elementProps={{
            variant: 'contained',
            style: { backgroundColor: 'secondary.main', padding: '0', minWidth: 'auto' },
            children: <i className='tabler-plus' style={{ color: 'secondary.contrastText' }} />,
            'aria-label': 'Añadir documentos adicionales'
          }}
          dialog={AñadirDocumentoDialog}
          dialogProps={{
            data: {
              id,
              type,
              data_testidSubir
            }
          }}
          data_testid={data_testidAbrir}
        />
      </div>
      <div style={{ marginTop: '5px' }}>
        {values?.map((doc: any) => (
          <div
            key={doc.id}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderBottom: '1px solid',
              borderColor: 'divider',
              padding: '8px 0'
            }}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px' }}>
              {/* Descripción y nombre del archivo alineados horizontalmente */}
              <span
                style={{
                  color: 'text.primary',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  maxWidth: '150px'
                }}
              >
                {doc.description || 'Sin descripción'}
              </span>
              <a
                href={doc.fileStorage?.linkFile}
                target='_blank'
                rel='noopener noreferrer'
                style={{
                  color: 'primary.main',
                  textDecoration: 'none',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  maxWidth: '150px'
                }}
              >
                {doc.fileStorage?.originalName}
              </a>
            </div>
            <Button
              onClick={() => handleDelete(doc.id)}
              style={{
                backgroundColor: 'transparent',
                border: 'none',
                cursor: 'pointer'
              }}
              disabled={deletingDocument || readOnly}
              data-testid={data_testidEliminar}
            >
              <i className='tabler-square-rounded-letter-x' style={{ fontSize: '30px', color: 'error.main' }} />
            </Button>
          </div>
        ))}
      </div>
    </div>
  )
}

export default AdicionarDocumentos
