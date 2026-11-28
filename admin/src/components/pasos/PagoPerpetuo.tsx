'use client'

// React Imports

import Typography from '@mui/material/Typography'
import { es } from 'date-fns/locale'
import { Grid } from '@mui/material'
import CustomTextField from '@/@core/components/mui/TextField'
import { Controller, useForm } from 'react-hook-form'
import { PeriodicPayment } from '@/types/types'
// import { companyFileStorages } from '@/types/types'
import { useUpdatePeriodicPaymentMutation } from '../../peticiones/campaigns'
import AppReactDatepicker from '@/libs/styles/AppReactDatepicker'
import { toast } from 'react-toastify'
type CompanyImageProps = {
  labelName?: string
  subtitle?: string
  type?: any
  initialValues?: any
  id?: string
  values?: PeriodicPayment
  data_testidSubir?: string
  data_testidEliminar?: string
  readOnly?: boolean
}

const PagoPerpetuo = ({
  //   labelName,
  //   subtitle = 'Permitidos archivos JPG, GIF o PNG. Tamaño Prom. de 850×700 px, Tamaño Máx de 800 KB.',
  //   type,
  id,
  values,
  readOnly,
  initialValues
  //   data_testidSubir,
  //   data_testidEliminar
}: CompanyImageProps) => {
  // States

  const { mutate: updatePeriodic } = useUpdatePeriodicPaymentMutation()

  const handlePatchField = (fieldName: keyof PeriodicPayment) => {
    if (!id) return
    const value = watch(fieldName)
    const formattedValue =
      fieldName === 'startPaymentDate' && value instanceof Date ? value.toISOString().split('T')[0] : value

    updatePeriodic({ id: id, [fieldName]: formattedValue })
  }

  const defaultValues: PeriodicPayment = {
    startPaymentDate: null,
    periodNum: null,
    profitability: null
  }

  const getInitialValues = (values?: PeriodicPayment) => {
    if (!values) {
      return defaultValues
    }

    return {
      ...defaultValues,

      startPaymentDate: values?.startPaymentDate ? new Date(values.startPaymentDate) : '',
      periodNum: values?.periodNum || '',
      profitability: values?.profitability || ''
    }
  }

  const {
    register,
    // handleSubmit,
    control,
    watch,
    // reset,
    // setValue,
    formState: { errors }
  } = useForm<PeriodicPayment>({
    //@ts-ignore
    defaultValues: getInitialValues(values)
  })

  return (
    <>
      <Grid container spacing={2} sx={{ marginTop: 2 }}>
        <Grid item xs={12} sm={6}>
          <Typography variant='h6' fontWeight='bold' sx={{ alignSelf: 'start' }}>
            Fecha de inicio del pago (UTC)
          </Typography>

          <Controller
            name='startPaymentDate'
            control={control}
            rules={{
              required: 'Debe seleccionar una fecha.',
              validate: value => {
                if (!value) return 'Debe seleccionar una fecha.'
                const referenceDate = initialValues?.endDate
                  ? new Date(
                      new Date(initialValues.endDate).getUTCFullYear(),
                      new Date(initialValues.endDate).getUTCMonth(),
                      new Date(initialValues.endDate).getUTCDate(),
                      0,
                      0,
                      0,
                      0
                    )
                  : new Date()
                referenceDate.setHours(0, 0, 0, 0) 

                return value >= referenceDate || `La fecha debe ser a partir de ${referenceDate.toLocaleDateString()}.`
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
                  if (!readOnly) field.onChange(date)
                }}
                onBlur={() => {
                  const value = field.value
                  if (!readOnly) {
                    if (!value) {
                      toast.error('Debe seleccionar una fecha.')
                    } else {
                      const today = new Date()
                      today.setHours(0, 0, 0, 0)
                      if (value < today) {
                        toast.error('La fecha debe ser a partir de hoy.')
                      } else {
                        handlePatchField('startPaymentDate')
                      }
                    }
                  }
                }}
                locale = {es} 
                readOnly={readOnly}
                showYearDropdown
                showMonthDropdown
                dateFormat='dd/MM/yyyy'
                placeholderText='DD/MM/YYYY'
                minDate={
                  initialValues?.endDate
                    ? new Date(
                        new Date(initialValues.endDate).getUTCFullYear(),
                        new Date(initialValues.endDate).getUTCMonth(),
                        new Date(initialValues.endDate).getUTCDate()+1,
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
                maxDate={
                  initialValues?.endDate
                    ? new Date(
                        new Date(initialValues.endDate).getUTCFullYear() + 5,
                        new Date(initialValues.endDate).getUTCMonth(),
                        new Date(initialValues.endDate).getUTCDate(),
                        0,
                        0,
                        0,
                        0
                      )
                    : new Date(
                        new Date().getUTCFullYear() + 5,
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
                    readOnly={readOnly}
                    inputProps={{ 'data-testid': 'fecha-de-inicio' }}
                    error={!!errors.startPaymentDate}
                    helperText={errors.startPaymentDate?.message}
                    fullWidth
                  />
                }
              />
            )}
          />
        </Grid>
        <Grid item xs={12} sm={6}>
          <Typography variant='h6' fontWeight='bold' sx={{ alignSelf: 'start' }}>
            % Estimado de renta
          </Typography>

          <CustomTextField
            inputProps={{ 'data-testid': 'estimado-renta' }}
            fullWidth
            allowPhoneChars
            digitLimit={5}
            readOnly={readOnly}
            placeholder='% Estimado'
            {...register('profitability', {
              setValueAs: value => (value ? parseFloat(value) : undefined),
              min: {
                value: 1,
                message: 'El porcentaje debe ser mayor a 1.'
              },
              max: {
                value: 100,
                message: 'El porcentaje debe ser menor a 100.'
              },
              validate: value => !isNaN(Number(value)) || 'Debe ingresar un número válido.',
              onBlur: () => {
                const value = watch('profitability')
                if (isNaN(Number(value))) {
                  toast.error('Debe ingresar un número válido.')
                } else if (Number(value) > 100) {
                  toast.error('El porcentaje debe ser menor a 100.')
                } else if (Number(value) <= 0) {
                  toast.error('El porcentaje debe ser mayor a 0.')
                } else {
                  handlePatchField('profitability')
                }
              }
            })}
            error={!!errors.profitability}
            helperText={errors.profitability?.message}
            sx={{ marginTop: 0 }}
          />
        </Grid>
      </Grid>
      <Grid container spacing={2} sx={{ marginTop: 2 }}>
        <Grid item xs={12} sm={6}>
          <Typography variant='h6' fontWeight='bold' sx={{ alignSelf: 'start' }}>
            Frecuencia de pago
          </Typography>
          <Grid container spacing={2} sx={{ marginTop: 2 }}>
            <Grid item xs={12} sm={6}>
              <CustomTextField
                inputProps={{ 'data-testid': 'frecuencia-pago' }}
                fullWidth
                allowPhoneChars
                readOnly={readOnly}
                placeholder='Nro'
                {...register('periodNum', {
                  setValueAs: value => (value ? parseFloat(value) : undefined),
                  min: {
                    value: 1,
                    message: 'La frecuencia debe ser al menos 1.'
                  },
                  max: {
                    value: 24,
                    message: 'La frecuencia debe ser máximo 24.'
                  },
                  validate: value => !isNaN(Number(value)) || 'Debe ingresar un número válido.',
                  onBlur: () => {
                    const value = watch('periodNum')
                    if (isNaN(Number(value))) {
                      toast.error('Debe ingresar un número válido.')
                    } else if (Number(value) < 1) {
                      toast.error('La frecuencia debe ser al menos 1.')
                    } else if (Number(value) > 24) {
                      toast.error('La frecuencia debe ser máximo 24')
                    } else {
                      handlePatchField('periodNum')
                    }
                  }
                })}
                error={!!errors.periodNum}
                helperText={errors.periodNum?.message}
                sx={{ marginTop: 0 }}
              />
            </Grid>
            <Grid item xs={12} sm={6} sx={{ alignSelf: 'center' }}>
              <Typography variant='h6' fontWeight='bold' sx={{ alignSelf: 'center' }}>
                Meses
              </Typography>
            </Grid>
          </Grid>
        </Grid>
      </Grid>
    </>
  )
}

export default PagoPerpetuo
