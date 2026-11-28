'use client'

import { useState } from 'react'

import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import IconButton from '@mui/material/IconButton'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import TextField from '@mui/material/TextField'
import CircularProgress from '@mui/material/CircularProgress'
import Tooltip from '@mui/material/Tooltip'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import Checkbox from '@mui/material/Checkbox'
import FormControlLabel from '@mui/material/FormControlLabel'
import FormGroup from '@mui/material/FormGroup'
import Paper from '@mui/material/Paper'
import Box from '@mui/material/Box'

import { useDeleteTestCampaignsMutation } from '@/peticiones/solanaCampaigns'
import { toast } from 'react-toastify'

interface TestCampaign {
  id: string
  campaignId: string
  name: string
  projectId: string
  state: string
  isTest: boolean
}

interface TestCampaignsTableProps {
  campaigns: TestCampaign[]
  isLoading: boolean
  role?: string
}

const TestCampaignsTable = ({ campaigns, isLoading, role }: TestCampaignsTableProps) => {
  const [selectAll, setSelectAll] = useState(false)
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [deleteReason, setDeleteReason] = useState('')
  const [deletingIds, setDeletingIds] = useState<string[]>([])

  const { mutate: deleteTestCampaigns, isLoading: deleting } = useDeleteTestCampaignsMutation()

  const handleSelectAll = (checked: boolean) => {
    setSelectAll(checked)
    if (checked) {
      setSelectedIds(campaigns.map(c => c.id))
    } else {
      setSelectedIds([])
    }
  }

  const handleSelectRow = (id: string, checked: boolean) => {
    if (checked) {
      setSelectedIds(prev => [...prev, id])
    } else {
      setSelectedIds(prev => prev.filter(i => i !== id))
    }
    setSelectAll(selectedIds.length + (checked ? 1 : -1) === campaigns.length)
  }

  const handleDeleteClick = (ids: string[]) => {
    setDeletingIds(ids)
    setDeleteReason('')
    setDeleteDialogOpen(true)
  }

  const handleDeleteConfirm = () => {
    if (!deleteReason.trim()) {
      toast.error('Debe ingresar un motivo para la eliminación.')
      return
    }
    deleteTestCampaigns(
      { campaignIds: deletingIds, reason: deleteReason },
      {
        onSuccess: () => {
          toast.success(`${deletingIds.length} campaña(s) eliminada(s) correctamente`)
          setDeleteDialogOpen(false)
          setSelectedIds([])
          setSelectAll(false)
        },
        onError: (err: any) => {
          toast.error(err?.response?.data?.error?.message || err?.message || 'Error al eliminar')
        },
      }
    )
  }

  const filteredCampaigns = campaigns.filter(c => c.isTest)

  if (isLoading) {
    return (
      <Paper sx={{ p: 4, textAlign: 'center' }}>
        <CircularProgress size={50} color='primary' />
        <Typography variant='body1' sx={{ mt: 2, display: 'block' }}>
          Cargando campañas de prueba…
        </Typography>
      </Paper>
    )
  }

  if (filteredCampaigns.length === 0) {
    return (
      <Paper sx={{ p: 4, textAlign: 'center' }}>
        <Typography variant='h6' color='text.secondary' gutterBottom>
          No hay campañas de prueba
        </Typography>
        <Typography variant='body1' color='text.secondary' paragraph>
          Las campañas E2E creadas por los tests automatizados aparecerán aquí cuando se marquen con isTest=true.
        </Typography>
      </Paper>
    )
  }

  const isSuper = role === 'SUPER'

  return (
    <Card>
      <CardContent>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2, flexWrap: 'wrap', gap: 1 }}>
          <Typography variant='h6'>
            Campañas de prueba (E2E) <Chip label={filteredCampaigns.length} size='small' color='primary' />
          </Typography>
          {isSuper && (
            <FormGroup row>
              <FormControlLabel
                control={<Checkbox checked={selectAll} onChange={e => handleSelectAll(e.target.checked)} />}
                label='Seleccionar todas'
              />
            </FormGroup>
          )}
        </Box>

        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>
                  {isSuper && <Checkbox />}
                </TableCell>
                <TableCell>Nombre</TableCell>
                <TableCell>Campaign ID</TableCell>
                <TableCell>Proyecto</TableCell>
                <TableCell>Estado</TableCell>
                <TableCell>Acciones</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredCampaigns.map(campaign => (
                <TableRow key={campaign.id} hover>
                  <TableCell padding='checkbox'>
                    {isSuper && (
                      <Checkbox
                        checked={selectedIds.includes(campaign.id)}
                        onChange={e => handleSelectRow(campaign.id, e.target.checked)}
                      />
                    )}
                  </TableCell>
                  <TableCell>
                    <Typography fontWeight={500}>{campaign.name}</Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant='body2' sx={{ fontFamily: 'monospace', fontSize: 12 }}>
                      {campaign.campaignId}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant='body2' sx={{ fontFamily: 'monospace', fontSize: 12 }}>
                      {campaign.projectId}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={campaign.state}
                      color={campaign.state === 'active' ? 'primary' : campaign.state === 'draft' ? 'default' : 'secondary'}
                      size='small'
                    />
                  </TableCell>
                  <TableCell>
                    {isSuper && (
                      <Tooltip title='Eliminar permanentemente'>
                        <IconButton
                          size='small'
                          onClick={() => handleDeleteClick([campaign.id])}
                          disabled={deleting}
                        >
                          <i className='tabler-trash text-error' />
                        </IconButton>
                      </Tooltip>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>

        {isSuper && selectedIds.length > 0 && (
          <Box sx={{ mt: 2, display: 'flex', gap: 1, justifyContent: 'flex-end' }}>
            <Button
              variant='contained'
              color='error'
              onClick={() => handleDeleteClick(selectedIds)}
              disabled={deleting}
              startIcon={deleting ? <CircularProgress size={20} color='inherit' /> : null}
            >
              {deleting ? 'Eliminando…' : `Eliminar ${selectedIds.length} seleccionada(s)`}
            </Button>
          </Box>
        )}

        {!isSuper && (
          <Typography variant='body2' color='text.secondary' sx={{ mt: 2 }}>
            Solo los usuarios con rol SUPER pueden eliminar campañas de prueba.
          </Typography>
        )}
      </CardContent>
    </Card>
  )
}

export default TestCampaignsTable