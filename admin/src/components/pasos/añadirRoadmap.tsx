'use client'

import Button from '@mui/material/Button'

import { Typography } from '@mui/material'
import { useDeleteMilestonesMutation } from '@/peticiones/projects'
import OpenDialogOnElementClick from '../dialogs/OpenDialogOnElementClick'
import AñadirRoadmapHitoDialog from '../dialogs/añadirHito'
import { CampaignMilestone } from '@/types/types'
import { FC, HTMLAttributes } from 'react'

const DivWrapper: FC<HTMLAttributes<HTMLDivElement>> = props => {
  return <div {...props} />
}
type ProjectDocProps = {
  labelName?: string
  subtitle?: string
  type?: any
  id?: string
  values?: any
  data_testidSubir?: string
  data_testidEliminar?: string
  data_testidAbrir?: string
  readOnly: boolean
}

const AdicionarRoadMaps = ({
  id,
  values,
  data_testidSubir,
  data_testidAbrir,
  data_testidEliminar,
  readOnly
}: ProjectDocProps) => {
  const { mutate: deleteMilestone, isLoading: deletingMilestone } = useDeleteMilestonesMutation()

  const handleDelete = (iddoc: string) => {
    deleteMilestone({ id: iddoc })
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)

    const utcDate = new Date(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())

    const options: Intl.DateTimeFormatOptions = { day: '2-digit', month: 'long', year: 'numeric' }
    return utcDate.toLocaleDateString('es-ES', options)
  }

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <Typography variant='h5' color='primary'>
          Roadmap
        </Typography>
        <OpenDialogOnElementClick
          disableButton={readOnly}
          element={Button}
          elementProps={{
            variant: 'contained',
            style: { backgroundColor: 'secondary.main', padding: '0', minWidth: 'auto' },
            children: <i className='tabler-plus' />,
            'aria-label': 'Añadir documentos adicionales'
          }}
          dialog={AñadirRoadmapHitoDialog}
          dialogProps={{
            data: {
              id,
              data_testidSubir
            }
          }}
          data_testid={data_testidAbrir}
        />
      </div>
      <div style={{ marginTop: '5px' }}>
        {values
          ?.sort((a: CampaignMilestone, b: CampaignMilestone) => {
            return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
          })
          .map((doc: CampaignMilestone) => (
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
              <OpenDialogOnElementClick
                element={DivWrapper}
                disableButton={readOnly}
                elementProps={{
                  style: {
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    gap: '12px',
                    flexGrow: 1,
                    justifyContent: 'center',
                    cursor: 'pointer'
                  },
                  children: (
                    <>
                      <span
                        style={{
                          color: 'text.primary',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          maxWidth: '150px'
                        }}
                      >
                        {formatDate(doc.targetDate)}
                      </span>
                      <span
                        style={{
                          color: 'text.secondary',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          maxWidth: '150px'
                        }}
                      >
                        {doc.description || 'Sin descripción'}
                      </span>
                    </>
                  )
                }}
                dialog={AñadirRoadmapHitoDialog}
                dialogProps={{
                  data: {
                    id,
                    data_testidSubir,
                    milestone: doc
                  }
                }}
              />

              <Button
                onClick={() => handleDelete(doc.id)}
                style={{
                  backgroundColor: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  marginLeft: 'auto'
                }}
                disabled={deletingMilestone || readOnly}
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

export default AdicionarRoadMaps
