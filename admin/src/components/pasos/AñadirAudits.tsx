'use client'

import Button from '@mui/material/Button'

import { Card, CardMedia, Grid, IconButton } from '@mui/material'
import { useDeleteAuditDocumentMutation } from '@/peticiones/projects'
import OpenDialogOnElementClick from '../dialogs/OpenDialogOnElementClick'
import AñadirAuditDialog from '../dialogs/añadiraudit'
import { ProjectDoc } from '@/types/types'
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

const AñadirAudits = ({
  type,
  id,
  values,
  data_testidSubir,
  data_testidEliminar,
  data_testidAbrir,
  readOnly
}: ProjectDocProps) => {
  const { mutate: deleteAudit, isLoading: deletingAudit } = useDeleteAuditDocumentMutation()
  const handleDelete = (idaudit: string) => {
    deleteAudit({ id: idaudit })
  }
  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <OpenDialogOnElementClick
          element={Button}
          disableButton={readOnly}
          elementProps={{
            variant: 'contained',
            color: 'primary',
            children: 'Añadir Audit',
            'aria-label': 'Añadir-audits'
          }}
          dialog={AñadirAuditDialog}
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

      <div
        style={{
          background: 'background.paper',
          border: '1px solid',
          borderColor: 'divider',
          borderRadius: '8px',
          padding: '16px',
          marginTop: '16px'
        }}
      >
        {values && values.length > 0 && (
          <Grid container spacing={2}>
            {values?.map((doc: ProjectDoc) => {
              const validLink = doc.link.startsWith('http') ? doc.link : `https://${doc.link}`

              return (
                <Grid item xs={12} sm={6} key={doc.id}>
                  <div style={{ position: 'relative' }}>
                    <IconButton
                      size='small'
                      onClick={() => handleDelete(doc.id)}
                      disabled={deletingAudit || readOnly}
                      style={{
                        position: 'absolute',
                        top: '8px',
                        right: '8px',
                        background: 'background.paper',
                        border: '1px solid',
                        borderColor: 'divider',
                        boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)',
                        zIndex: 10
                      }}
                      data-testid={data_testidEliminar}
                    >
                      <i className='tabler-x' style={{ fontSize: '16px', color: 'error.main' }} />
                    </IconButton>

                    {/* Imagen */}
                    <a href={validLink} target='_blank' rel='noopener noreferrer' style={{ textDecoration: 'none' }}>
                      <Card
                        style={{
                          borderRadius: '8px',
                          overflow: 'hidden'
                        }}
                      >
                        <CardMedia
                          component='img'
                          height='150'
                          image={doc.image?.linkFile}
                          alt={doc.image?.originalName || 'Imagen'}
                          style={{
                            cursor: 'pointer',
                            objectFit: 'cover'
                          }}
                        />
                      </Card>
                    </a>
                  </div>
                </Grid>
              )
            })}
          </Grid>
        )}
      </div>
    </div>
  )
}

export default AñadirAudits
