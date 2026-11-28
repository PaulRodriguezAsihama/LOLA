'use client'

// MUI Imports
import Grid from '@mui/material/Grid'
import Dialog from '@mui/material/Dialog'
import Button from '@mui/material/Button'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import { es } from 'date-fns/locale'
// import Typography from '@mui/material/Typography'

// Component Imports
import DialogCloseButton from '../DialogCloseButton'
import CustomTextField from '@core/components/mui/TextField'
import { toast } from 'react-toastify'
import { CircularProgress } from '@mui/material'
import { Controller, useForm } from 'react-hook-form'
import AppReactDatepicker from '@/libs/styles/AppReactDatepicker'
import { useCreateCampaingPaymentMutation } from '@/peticiones/campaigns'

// import OpenDialogOnElementClick from '../OpenDialogOnElementClick'
// import OtorgarVerificacionUsuarioDialog from '../otorgar-verificacion'
// import DenegarVerificacionUsuarioDialog from '../denegar-verificacion'
type FormData = {
  ratio: string | null
  profitability: string | null
  paymentDate: Date | null
}

type EditUserInfoData = {
  type: string
  id: string
  values: any
  data_testidSubir: string
}

type EditUserInfoProps = {
  open: boolean
  setOpen: (open: boolean) => void
  data: EditUserInfoData
}

const AñadirPagoDialog = ({ open, setOpen, data }: EditUserInfoProps) => {
  const { control, handleSubmit, reset, register, formState } = useForm<FormData>({
    defaultValues: {
      ratio: '',
      profitability: '',
      paymentDate: null
    }
  })
  const handleClose = () => {
    setOpen(false)
    reset()
  }

  const { mutate: createPayment, isLoading: creatingPayment } = useCreateCampaingPaymentMutation()

  const { errors } = formState

  const onSubmit = (formData: FormData) => {
    if (!formData.paymentDate) {
      toast.error('Debe seleccionar una fecha.')
      return
    }
    const ratioNumber = formData.ratio ? parseFloat(formData.ratio) : null
    const profitabilityNumber = formData.profitability ? parseFloat(formData.profitability) : null

    const payload = {
      ratio: ratioNumber,
      profitability: profitabilityNumber,
      paymentDate: formData.paymentDate.toISOString().split('T')[0]
    }

    createPayment(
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
        {'Añadir Pago'}
      </DialogTitle>

      <DialogContent className='overflow-visible pbs-0 sm:pli-16'>
        <form onSubmit={handleSubmit(onSubmit)}>
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <Controller
                name='paymentDate'
                control={control}
                rules={{
                  required: 'Debe seleccionar una fecha.',
                  validate: value => {
                    if (!value) return 'Debe seleccionar una fecha.'
                    const referenceDate = data?.values?.endDate
                      ? new Date(
                          new Date(data?.values.endDate).getUTCFullYear(),
                          new Date(data?.values.endDate).getUTCMonth(),
                          new Date(data?.values.endDate).getUTCDate(),
                          0,
                          0,
                          0,
                          0
                        )
                      : new Date()
                    referenceDate.setHours(0, 0, 0, 0)

                    return (
                      value >= referenceDate || `La fecha debe ser a partir de ${referenceDate.toLocaleDateString()}.`
                    )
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
                    locale={es}
                    dateFormat='dd/MM/yyyy'
                    placeholderText='DD/MM/YYYY'
                    minDate={
                      data?.values?.endDate
                        ? new Date(
                            new Date(data?.values.endDate).getUTCFullYear(),
                            new Date(data?.values.endDate).getUTCMonth(),
                            new Date(data?.values.endDate).getUTCDate(),
                            0,
                            0,
                            0,
                            0
                          )
                        : new Date(
                            new Date().getUTCFullYear(),
                            new Date().getUTCMonth(),
                            new Date().getUTCDate(),
                            0,
                            0,
                            0,
                            0
                          )
                    }
                    customInput={
                      <CustomTextField
                        inputProps={{ 'data-testid': 'fecha-de-pago' }}
                        error={!!errors.paymentDate}
                        helperText={errors.paymentDate?.message}
                        fullWidth
                        label='Fecha de pago (UTC)'
                      />
                    }
                  />
                )}
              />
            </Grid>
            <Grid container spacing={2} sx={{ marginTop: 2 }}>
              <Grid item xs={12} sm={6}>
                <CustomTextField
                  fullWidth
                  allowPhoneChars
                  digitLimit={5}
                  label='% Capital estimado'
                  error={!!errors.ratio}
                  helperText={errors.ratio?.message}
                  {...register('ratio', {
                    required: 'El capital es obligatorio',
                    max: {
                      value: 100,
                      message: 'El porcentaje no puede ser mayor a 100.'
                    },
                    min: {
                      value: 0.001,
                      message: 'El porcentaje debe ser mayor a 0.'
                    },

                    validate: value => {
                      if (isNaN(Number(value))) return 'Debe ingresar un número válido.'
                      return true
                    }
                  })}
                  inputProps={{
                    'data-testid': 'porcentaje-capital'
                  }}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <CustomTextField
                  fullWidth
                  digitLimit={5}
                  allowPhoneChars
                  label='% Ganancias estimado'
                  error={!!errors.profitability}
                  helperText={errors.profitability?.message}
                  {...register('profitability', {
                    required: 'La ganancia es obligatoria.',
                    max: {
                      value: 100,
                      message: 'El porcentaje no puede ser mayor a 100.'
                    },
                    min: {
                      value: 0.001,
                      message: 'El porcentaje debe ser mayor a 0.'
                    },

                    validate: value => {
                      if (isNaN(Number(value))) return 'Debe ingresar un número válido.'

                      return true
                    }
                  })}
                  inputProps={{
                    'data-testid': 'porcentaje-ganancias'
                  }}
                />
              </Grid>
            </Grid>
          </Grid>
        </form>
      </DialogContent>
      <DialogActions className='justify-start pbs-0 sm:pbe-16 sm:pli-16'>
        <>
          <Button
            variant='contained'
            data-testid='guardar-pago'
            onClick={handleSubmit(onSubmit)}
            disabled={creatingPayment}
          >
            {creatingPayment ? <CircularProgress color='inherit' /> : 'Guardar'}
          </Button>
          <Button
            variant='outlined'
            color='error'
            onClick={handleClose}
            disabled={creatingPayment}
            data-testid='cancelar-pago'
          >
            Cancelar
          </Button>
        </>
      </DialogActions>
    </Dialog>
  )
}

export default AñadirPagoDialog
