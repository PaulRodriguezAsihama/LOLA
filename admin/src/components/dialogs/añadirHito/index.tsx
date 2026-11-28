'use client'

// React Imports
import { useEffect } from 'react'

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
import { toast } from 'react-toastify'
import { CircularProgress } from '@mui/material'
import { Controller, useForm } from 'react-hook-form'
import AppReactDatepicker from '@/libs/styles/AppReactDatepicker'
import { useCreateCampaingMilestonesMutation, useUpdateCampaingMilestonesMutation } from '@/peticiones/campaigns'
import { CampaignMilestone } from '@/types/types'
// import OpenDialogOnElementClick from '../OpenDialogOnElementClick'
// import OtorgarVerificacionUsuarioDialog from '../otorgar-verificacion'
// import DenegarVerificacionUsuarioDialog from '../denegar-verificacion'
type FormData = {
  description: string
  targetDate: Date | null
}

type EditUserInfoData = {
  type: string
  id: string
  data_testidSubir: string
  milestone: CampaignMilestone
}

type EditUserInfoProps = {
  open: boolean
  setOpen: (open: boolean) => void
  data: EditUserInfoData
}

const AñadirRoadmapHitoDialog = ({ open, setOpen, data }: EditUserInfoProps) => {
  const { control, handleSubmit, reset, setValue, register, formState } = useForm<FormData>({
    defaultValues: {
      description: '',
      targetDate: null
    }
  })
  const { mutate: createMilestone, isLoading: creatingMilestone } = useCreateCampaingMilestonesMutation()
  const { mutate: updateMilestone, isLoading: updatingMilestone } = useUpdateCampaingMilestonesMutation()

  const { errors } = formState

  const handleClose = () => {
    setOpen(false)
    reset()
  }

  useEffect(() => {
    if (open && data?.milestone) {
      setValue('description', data.milestone.description)
      setValue('targetDate', new Date(data.milestone.targetDate))
    }
  }, [open, data, setValue])

  const onSubmit = (formData: FormData) => {
    if (!formData.targetDate) {
      toast.error('Debe seleccionar una fecha.')
      return
    }

    const payload = {
      description: formData.description,
      targetDate: formData.targetDate.toISOString().split('T')[0]
    }

    if (data?.milestone) {
      updateMilestone(
        { id: data.milestone.id, data: payload },
        {
          onSuccess: () => {
            handleClose()
          },
          onError: () => {
            toast.error('Hubo un error al actualizar el hito.')
          }
        }
      )
    } else {
      createMilestone(
        {
          id: data.id,
          data: payload
        },
        {
          onSuccess: () => {
            handleClose()
          },
          onError: () => {
            toast.error('Hubo un error al agregar el hito.')
          }
        }
      )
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
      <DialogCloseButton onClick={handleClose} disableRipple>
        <i className='tabler-x' />
      </DialogCloseButton>
      <DialogTitle variant='h4' className='flex gap-2 flex-col text-center text-bold sm:pbs-16 sm:pbe-6 sm:pli-16'>
        {data?.milestone ? 'Editar hito de roadmap' : 'Adiciona un nuevo hito de roadmap'}
      </DialogTitle>

      <DialogContent className='overflow-visible pbs-0 sm:pli-16'>
        <form onSubmit={handleSubmit(onSubmit)}>
          <Grid container spacing={5}>
            <Grid item xs={12}>
              <CustomTextField
                fullWidth
                label='Actividad'
                error={!!errors.description}
                helperText={errors.description?.message}
                {...register('description', {
                  required: 'La actividad es obligatoria.',
                  maxLength: {
                    value: 64,
                    message: 'La actividad no debe exceder los 64 caracteres.'
                  },
                  validate: value =>
                    value.trim().length > 0 || 'La actividad no puede estar vacía o contener solo espacios.'
                })}
                inputProps={{
                  'data-testid': data?.data_testidSubir
                }}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <Controller
                name='targetDate'
                control={control}
                rules={{
                  required: 'Debe seleccionar una fecha.',
                  validate: value => {
                    if (!value) return 'Debe seleccionar una fecha.'
                    const today = new Date()
                    today.setHours(0, 0, 0, 0)
                    return value >= today || 'La fecha no debe ser a partir de hoy.'
                  }
                }}
                render={({ field }) => (
                  <AppReactDatepicker
                    selected={
                      field.value
                        ? new Date(field.value.getUTCFullYear(), field.value.getUTCMonth(), field.value.getUTCDate())
                        : null
                    }
                    onChange={date => {
                      if (date) {
                        const utcDate = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))
                        field.onChange(utcDate)
                      } else {
                        field.onChange(date)
                      }
                    }}
                    showYearDropdown
                    showMonthDropdown
                    dateFormat='dd/MM/yyyy'
                    placeholderText='DD/MM/YYYY'
                    minDate={new Date()}
                    customInput={
                      <CustomTextField
                        inputProps={{
                          'data-testid': 'input-fecha-roadmap'
                        }}
                        error={!!errors.targetDate}
                        helperText={errors.targetDate?.message}
                        fullWidth
                        label='Fecha'
                      />
                    }
                  />
                )}
              />
            </Grid>
          </Grid>
        </form>
      </DialogContent>
      <DialogActions className='justify-center pbs-0 sm:pbe-16 sm:pli-16'>
        <>
          <Button
            variant='contained'
            data-testid='guardar-roadmap'
            onClick={handleSubmit(onSubmit)}
            disabled={creatingMilestone || updatingMilestone}
          >
            {creatingMilestone || updatingMilestone ? <CircularProgress color='inherit' /> : 'Guardar'}
          </Button>
          <Button
            variant='outlined'
            color='error'
            onClick={handleClose}
            disabled={creatingMilestone || updatingMilestone}
            data-testid='cancelar-archivo-documento-adicional'
          >
            Cancelar
          </Button>
        </>
      </DialogActions>
    </Dialog>
  )
}

export default AñadirRoadmapHitoDialog
