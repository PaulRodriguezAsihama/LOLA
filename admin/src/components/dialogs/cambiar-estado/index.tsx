'use client'

// React Imports
import { useEffect, useState } from 'react'

// MUI Imports
import Grid from '@mui/material/Grid'
import Dialog from '@mui/material/Dialog'
import Button from '@mui/material/Button'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import Typography from '@mui/material/Typography'

// Component Imports
import DialogCloseButton from '../DialogCloseButton'
import { Autocomplete, CircularProgress, Divider, TextField } from '@mui/material'
import { toast } from 'react-toastify'
import { Campaigns, News } from '@/types/types'
import { useDeleteCampaignMutation, useUpdateCampaignMutation } from '@/peticiones/campaigns'
import PickersTwoCalendars from '@/components/pasos/PickersTwoCalendars'

type EditUserInfoData = {
  name?: string
  lastName?: string
  userName?: string
  billingEmail?: string
  status?: string
  homeAddress?: string
  phone?: string
  language?: string[]
  region?: string
  useAsBillingAddress?: boolean
  identityRequests?: any
  country?: any
  campaigns: Campaigns[]
  news?: News[]
  id: string
}

type EditUserInfoProps = {
  open: boolean
  setOpen: (open: boolean) => void
  data?: EditUserInfoData
}

const CambiarEstadoDialog = ({ open, setOpen, data }: EditUserInfoProps) => {
  const [selectedIdForDates, setSelectedIdForDates] = useState<string | null>(null)
  const [selectedIdForCancel, setSelectedIdForCancel] = useState<string | null>(null)

  const { mutate: deleteCampaign, isLoading: deletingCampaign } = useDeleteCampaignMutation()
  const { mutate: updateCampaign, isLoading: updatingCampaign } = useUpdateCampaignMutation()

  const [dateRange, setDateRange] = useState<{
    start: Date | null
    end: Date | null
  }>({ start: null, end: null })

  const handleClose = () => {
    setOpen(false)
  }

  const campaignState = data?.campaigns?.[0]?.state || ''

  const canChangeStart = campaignState === 'NOT_STARTED'
  const canChangeEnd = campaignState === 'NOT_STARTED' || campaignState === 'ACTIVE' || campaignState === 'MIN_REACHED'

  const canChangeDates = canChangeStart || canChangeEnd

  useEffect(() => {
    if (data?.campaigns?.[0]?.startDate && data?.campaigns?.[0]?.endDate) {
      const toUTCDate = (isoDate: string): Date => {
        const date = new Date(isoDate) // Crear el objeto fecha desde ISO
        return new Date(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) // Convertirlo a UTC
      }

      const start = toUTCDate(data.campaigns[0].startDate)
      const end = toUTCDate(data.campaigns[0].endDate)

      setDateRange({ start, end })
    }
  }, [data])

  const handleUpdateCampaign = () => {
    if (!canChangeDates) {
      toast.error('No es posible modificar las fechas en este estado')
      return
    }
    if (!selectedIdForDates) {
      toast.error('Debe seleccionar una noticia para guardar las fechas')
      return
    }

    if (!dateRange.start || !dateRange.end) {
      toast.error('Debe seleccionar un rango de fechas')
      return
    }

    const formattedStart = dateRange.start.toISOString().split('T')[0]
    const formattedEnd = dateRange.end.toISOString().split('T')[0]

    updateCampaign(
      {
        id: data?.campaigns[0]?.id || '',
        startDate: formattedStart,
        endDate: formattedEnd,
        notifyNewId: selectedIdForDates
      },
      {
        onSuccess: () => {
          toast.success('Fechas actualizadas')
          handleClose()
        },
        onError: () => {
          toast.error('Hubo un error al guardar las fechas')
        }
      }
    )
  }

  const handleDeleteCampaign = () => {
    if (!selectedIdForCancel) {
      toast.error('Debe seleccionar una noticia para cancelar la campaña')
      return
    }

    deleteCampaign(
      {
        id: data?.campaigns[0]?.id,
        newId: selectedIdForCancel
      },
      {
        onSuccess: () => {
          handleClose()
        },
        onError: () => {
          toast.error('Hubo un error al cancelar la campaña')
        }
      }
    )
  }

  return (
    <Dialog
      fullWidth
      open={open}
      onClose={handleClose}
      maxWidth='md'
      scroll='body'
      sx={{ '& .MuiDialog-paper': { overflow: 'visible' } }}
    >
      <DialogCloseButton onClick={() => setOpen(false)} disableRipple>
        <i className='tabler-x' />
      </DialogCloseButton>
      <DialogTitle variant='h4' className='flex gap-2 flex-col text-center text-bold sm:pbs-5 sm:pbe-1 sm:pli-5'>
        {['NOT_STARTED', 'ACTIVE', 'MIN_REACHED'].includes(data?.campaigns?.[0]?.state || '') ? 'Cancelar Y ' : ''}
        Cambiar fechas de campaña
      </DialogTitle>
      <DialogContent className='overflow-visible pbs-0 sm:pli-16'>
        <Divider
          sx={{
            marginBottom: 6,
            marginTop: 2,
            borderColor: 'divider',
            borderWidth: '1px',
            width: '100%'
          }}
        />
        <Grid container spacing={5}>
          <Grid item xs={12}>
            <Grid container spacing={3}>
              <Grid item xs={12} sm={4}>
                <PickersTwoCalendars
                  start={dateRange.start}
                  end={dateRange.end}
                  canChangeStart={canChangeStart}
                  canChangeEnd={canChangeEnd}
                  onDateRangeChange={(start, end) => setDateRange({ start, end })}
                />
              </Grid>
              <Grid
                item
                xs={12}
                sm={5}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <Autocomplete
                  options={data?.news || []}
                  getOptionLabel={option => option.title}
                  noOptionsText='Primero debe tener una noticia'
                  onChange={(event, value) => setSelectedIdForDates(value?.id || null)}
                  sx={{ width: '100%' }}
                  renderInput={params => (
                    <TextField {...params} label='Selecciona una noticia' variant='outlined' fullWidth />
                  )}
                />
              </Grid>
              <Grid
                item
                xs={12}
                sm={3}
                className='flex flex-col items-center sm:items-center sm:justify-center sm:mt-5'
              >
                <Button
                  variant='contained'
                  color='success'
                  data-testid='eliminar-proyecto'
                  onClick={handleUpdateCampaign}
                  disabled={updatingCampaign}
                  className='w-full sm:w-auto'
                >
                  {updatingCampaign ? <CircularProgress color='inherit' /> : 'Guardar las fechas'}
                </Button>
              </Grid>
              <Divider
                sx={{
                  marginBottom: 6,
                  marginTop: 6,
                  marginLeft: 3,
                  borderColor: 'divider',
                  borderWidth: '1px',
                  width: '100%'
                }}
              />

              {['NOT_STARTED', 'ACTIVE', 'MIN_REACHED'].includes(data?.campaigns?.[0]?.state || '') ? (
                <>
                  <Grid item xs={12} sm={4} container justifyContent='center' alignItems='center'>
                    <Typography variant='h5' className='flex flex-col text-center'>
                      ¿Desea cancelar la campaña?
                    </Typography>
                  </Grid>
                  <Grid
                    item
                    xs={12}
                    sm={5}
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    <Autocomplete
                      options={data?.news || []}
                      getOptionLabel={option => option.title}
                      noOptionsText='Primero debe tener una noticia'
                      onChange={(event, value) => setSelectedIdForCancel(value?.id || null)}
                      sx={{ width: '100%' }}
                      renderInput={params => (
                        <TextField {...params} label='Selecciona una noticia' variant='outlined' fullWidth />
                      )}
                    />
                  </Grid>
                  <Grid item xs={12} sm={3} className='flex flex-col items-center sm:items-center sm:justify-center'>
                    <Button
                      variant='contained'
                      color='error'
                      data-testid='eliminar-proyecto'
                      onClick={handleDeleteCampaign}
                      disabled={deletingCampaign}
                      className='w-full sm:w-auto'
                    >
                      {deletingCampaign ? <CircularProgress color='inherit' /> : 'Cancelar la campaña'}
                    </Button>
                  </Grid>
                </>
              ) : null}
            </Grid>
          </Grid>
        </Grid>
      </DialogContent>
    </Dialog>
  )
}

export default CambiarEstadoDialog
