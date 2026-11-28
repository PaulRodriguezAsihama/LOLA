import CustomTextField from '@/@core/components/mui/TextField'
// import { useUpdateCompanyMutation } from '@/peticiones/company'
import { Campaigns, Companie, Token } from '@/types/types'
import { Divider, Grid, Typography } from '@mui/material'

import { useForm } from 'react-hook-form'
// import { useTheme } from '@mui/material/styles'
import { useUpdateProjectMutation, useUpdateTokensMutation } from '@/peticiones/projects'

import { toast } from 'react-toastify'
import ProjectImage from '../../../../components/pasos/ImagenProyecto'
import PagoPerpetuo from '@/components/pasos/PagoPerpetuo'
import PagoTemporal from '@/components/pasos/PagoTemporal'
import { useUpdateCampaignsMutation } from '@/peticiones/campaigns'

type IProps = {
  initialValues?: {
    createdAt: string
    updatedAt: string
    id: string
    headerTitle: string | null
    ticker: string | null
    descrTitle: string | null
    descrSubtitle: string | null
    descrVideoLink: string | null
    auditsDescription: string | null
    newsSubtitle: string | null
    tags: string[]
    recoveryWallet: string | null
    paymentWallet: string | null
    isPermanent: boolean
    state: string
    isCorrect: boolean
    colorPaletteId: string | null
    fontId: string | null
    companyId: string
    company: Companie
    tokens: Token[]
    campaigns: Campaigns[]
  }
}

type FormValues = {
  name: string
  ticker: string
  supply: string
  price: string
  paymentDateRange: string
  fundraisingGoal: string
  minFundraisingGoal: string
  warranty: string
  recoveryWallet: string
}

// const channelTypes = ['email', 'phone', 'linkedin', 'facebook', 'twitter', 'instagram']
export const Step3 = ({ initialValues }: any) => {
  const isReadOnly = initialValues?.state !== 'draft' && initialValues?.state !== 'inPostRequest'
  const {
    mutate: updateProject
    // isLoading: updating
  } = useUpdateProjectMutation()

  const {
    mutate: updateToken
    // isLoading: updating
  } = useUpdateTokensMutation()

  const {
    mutate: updatecampaign
    // isLoading: updating
  } = useUpdateCampaignsMutation()

  const defaultValues: FormValues = {
    name: '',
    ticker: '',
    recoveryWallet: '',
    supply: '',
    price: '',
    paymentDateRange: '',
    fundraisingGoal: '',
    minFundraisingGoal: '',
    warranty: ''
  }

  const getInitialValues = (initialValues?: IProps['initialValues']) => {
    if (!initialValues) {
      return defaultValues
    }

    return {
      ...defaultValues,

      name: initialValues?.tokens?.[0]?.name || '',
      ticker: initialValues?.tokens?.[0]?.ticker || '',
      supply: initialValues?.tokens?.[0]?.supply || '',
      price: initialValues?.tokens?.[0]?.price || '',
      recoveryWallet: initialValues?.recoveryWallet,
      paymentDateRange: initialValues?.campaigns?.[0]?.paymentDateRange ?? '', 
      fundraisingGoal: initialValues?.campaigns?.[0]?.fundraisingGoal || '',
      minFundraisingGoal: initialValues?.campaigns?.[0]?.minFundraisingGoal || '',
      warranty: initialValues?.campaigns?.[0]?.warranty || ''
    }
  }
  const {
    register,
    // handleSubmit,
    // control,
    watch,
    // reset,
    // setValue,
    formState: { errors }
  } = useForm<FormValues>({
    //@ts-ignore
    defaultValues: getInitialValues(initialValues)
  })

  const id = initialValues?.id
  const tokenid = initialValues?.tokens?.[0]?.id
  const campaignsid = initialValues?.campaigns?.[0]?.id

  const handlePatchField = (fieldName: keyof FormValues) => {
    if (!id) return
    const value = watch(fieldName)
    updateProject({ id: id, [fieldName]: value })
  }

  const handlePatchTokenField = (fieldName: keyof FormValues) => {
    if (!tokenid) return
    const value = watch(fieldName)
    const numericValue = ['supply', 'price'].includes(fieldName) ? parseFloat(value) : value
    updateToken({ id: tokenid, [fieldName]: numericValue })
  }

  const handlePatchCampaignField = (fieldName: keyof FormValues) => {
    if (!campaignsid) return
    const value = watch(fieldName)
    const numericValue = ['paymentDateRange', 'fundraisingGoal', 'minFundraisingGoal', 'warranty'].includes(fieldName)
      ? parseFloat(value)
      : value
    updatecampaign({ id: campaignsid, [fieldName]: numericValue })
  }

  return (
    <>
      <Grid
        item
        xs={12}
        sm={6}
        sx={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'start',
          height: '100%'
        }}
      >
        <Typography variant='h5' fontWeight='bold' color='primary' sx={{ alignSelf: 'start' }}>
          Datos generales del Token
        </Typography>

        <Grid container spacing={2} sx={{ marginTop: 2 }}>
          <Grid item xs={12} sm={6}>
            <Typography variant='h6' fontWeight='bold' sx={{ alignSelf: 'start' }}>
              Nombre de token
            </Typography>

            <CustomTextField
              allowAlphaNumeric
              readOnly={isReadOnly}
              inputProps={{ 'data-testid': 'nombre-token' }}
              fullWidth
              placeholder='Nombre de token'
              {...register('name', {
                minLength: { value: 2, message: 'El título debe tener al menos 2 caracteres.' },
                maxLength: { value: 64, message: 'El título debe tener máximo 64 caracteres.' },
                validate: value => value.trim().length > 0 || 'El título no debe ser solo espacios en blanco.',
                onBlur: () => {
                  const value = watch('name')
                  if (!value.trim()) {
                    toast.error('El nombre del token no debe ser solo espacios en blanco.')
                  } else if (value.trim().length < 2) {
                    toast.error('El nombre del token debe tener al menos 2 caracteres.')
                  } else if (value.trim().length > 64) {
                    toast.error('El nombre del token debe tener máximo 64 caracteres.')
                  } else {
                    handlePatchTokenField('name')
                  }
                }
              })}
              error={!!errors.name}
              helperText={errors.name?.message}
              sx={{ marginTop: 0 }}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <Typography variant='h6' fontWeight='bold' sx={{ alignSelf: 'start' }}>
              Ticker
            </Typography>

            <CustomTextField
              inputProps={{ 'data-testid': 'ticker-token' }}
              allowAlphaNumeric
              readOnly={isReadOnly}
              fullWidth
              placeholder='Ticker de token'
              {...register('ticker', {
                minLength: { value: 2, message: 'El título debe tener al menos 2 caracteres.' },
                maxLength: { value: 64, message: 'El título debe tener máximo 64 caracteres.' },
                validate: value => value.trim().length > 0 || 'El título no debe ser solo espacios en blanco.',
                onBlur: () => {
                  const value = watch('ticker')
                  if (!value.trim()) {
                    toast.error('El ticker no debe ser solo espacios en blanco.')
                  } else if (value.trim().length < 2) {
                    toast.error('El ticker debe tener al menos 2 caracteres.')
                  } else if (value.trim().length > 64) {
                    toast.error('El ticker debe tener máximo 64 caracteres.')
                  } else {
                    handlePatchTokenField('ticker')
                  }
                }
              })}
              error={!!errors.ticker}
              helperText={errors.ticker?.message}
              sx={{ marginTop: 0 }}
            />
          </Grid>
        </Grid>
        <Grid container spacing={2} sx={{ marginTop: 2 }}>
          <Grid item xs={12} sm={6}>
            <Typography variant='h6' fontWeight='bold' sx={{ alignSelf: 'start' }}>
              Total supply del token
            </Typography>

            <CustomTextField
              allowPhoneChars
              digitLimit={11}
              readOnly={isReadOnly}
              inputProps={{ 'data-testid': 'supply-token' }}
              fullWidth
              placeholder='Supply del token'
              {...register('supply', {
                setValueAs: value => (value ? parseFloat(value) : undefined),

                min: {
                  value: 100,
                  message: 'El supply debe ser más de 100.'
                },
                max: {
                  value: 100000000,
                  message: 'El supply no debe ser más de 100000000'
                },

                validate: value => !isNaN(Number(value)) || 'Debe ingresar un número válido.',
                onBlur: () => {
                  const value = watch('supply')
                  if (isNaN(Number(value))) {
                    toast.error('Debe ingresar un número válido.')
                  } else if (Number(value) < 100) {
                    toast.error('El supply debe ser a mayor a 100.')
                  } else if (Number(value) > 100000000) {
                    toast.error('El supply no debe ser a mayor a 100000000.')
                  } else {
                    handlePatchTokenField('supply')
                  }
                }
              })}
              error={!!errors.supply}
              helperText={errors.supply?.message}
              sx={{ marginTop: 0 }}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <Typography variant='h6' fontWeight='bold' sx={{ alignSelf: 'start' }}>
              Precio del token (USDT/token)
            </Typography>

            <CustomTextField
              inputProps={{ 'data-testid': 'precio-token' }}
              fullWidth
              digitLimit={7}
              allowPhoneChars
              readOnly={isReadOnly}
              placeholder='Precio inicial del token'
              {...register('price', {
                min: {
                  value: 0,
                  message: 'El precio debe ser al menos 0.'
                },
                max: {
                  value: 10000,
                  message: 'El precio no debe ser mayor a 10000.'
                },

                validate: value => !isNaN(Number(value)) || 'Debe ingresar un número válido.',
                onBlur: () => {
                  const value = watch('price')
                  if (isNaN(Number(value))) {
                    toast.error('Debe ingresar un número válido.')
                  } else if (Number(value) < 0) {
                    toast.error('El precio debe ser al menos 0')
                  } else if (Number(value) > 10000) {
                    toast.error('El precio no debe ser mayor a 10000')
                  } else {
                    handlePatchTokenField('price')
                  }
                }
              })}
              error={!!errors.price}
              helperText={errors.price?.message}
              sx={{ marginTop: 0 }}
            />
          </Grid>
        </Grid>
        <Grid container spacing={2} sx={{ marginTop: 2 }}>
          <Grid item xs={12} sm={6}>
            <Typography variant='h6' fontWeight='bold' sx={{ alignSelf: 'start' }}>
              Meta de recaudación
            </Typography>

            <CustomTextField
              inputProps={{ 'data-testid': 'meta-recaudacion' }}
              fullWidth
              allowPhoneChars
              readOnly={isReadOnly}
              digitLimit={11}
              placeholder='Target'
              {...register('fundraisingGoal', {
                min: {
                  value: 1000,
                  message: 'La meta de recaudación debe ser al menos 1000.'
                },
                max: {
                  value: 1000,
                  message: 'La meta de recaudación no debe ser mayor a 100000000.'
                },
                validate: value => !isNaN(Number(value)) || 'Debe ingresar un número válido.',
                onBlur: () => {
                  const value = watch('fundraisingGoal')
                  if (isNaN(Number(value))) {
                    toast.error('Debe ingresar un número válido.')
                  } else if (Number(value) < 1000) {
                    toast.error('La meta de recaudación debe ser al menos 1000.')
                  } else if (Number(value) > 100000000) {
                    toast.error('La meta de recaudación no debe ser mayor a 100000000.')
                  } else {
                    handlePatchCampaignField('fundraisingGoal')
                  }
                }
              })}
              error={!!errors.fundraisingGoal}
              helperText={errors.fundraisingGoal?.message}
              sx={{ marginTop: 0 }}
            />
          </Grid>

          <Grid item xs={12} sm={6}>
            <Typography variant='h6' fontWeight='bold' sx={{ alignSelf: 'start' }}>
              Meta mínima de recaudación
            </Typography>

            <CustomTextField
              inputProps={{ 'data-testid': 'meta-minima-recaudacion' }}
              fullWidth
              digitLimit={11}
              allowPhoneChars
              readOnly={isReadOnly}
              placeholder='Mínimo'
              {...register('minFundraisingGoal', {
                min: {
                  value: 0.1,
                  message: 'La meta mínima de recaudación debe ser al menos 0.1.'
                },
                max: {
                  value: 1000,
                  message: 'La meta mínima de recaudación no debe ser mayor a 100000000.'
                },
                validate: value => !isNaN(Number(value)) || 'Debe ingresar un número válido.',
                onBlur: () => {
                  const value = watch('minFundraisingGoal')
                  if (isNaN(Number(value))) {
                    toast.error('Debe ingresar un número válido.')
                  } else if (Number(value) < 0.1) {
                    toast.error('La meta mínima de recaudación debe ser al menos 0.1.')
                  } else if (Number(value) > 100000000) {
                    toast.error('La meta mínima de recaudación no debe ser mayor a 100000000.')
                  } else {
                    handlePatchCampaignField('minFundraisingGoal')
                  }
                }
              })}
              error={!!errors.minFundraisingGoal}
              helperText={errors.minFundraisingGoal?.message}
              sx={{ marginTop: 0 }}
            />
          </Grid>
        </Grid>
        <Grid container spacing={2} sx={{ marginTop: 2 }}>
          <Grid item xs={12} sm={6}>
            <Typography variant='h6' fontWeight='bold' sx={{ alignSelf: 'start' }}>
              Máximo tiempo de retraso por pago
            </Typography>

            <CustomTextField
              inputProps={{ 'data-testid': 'plazo-retraso' }}
              fullWidth
              digitLimit={3}
              allowPhoneChars
              readOnly={isReadOnly}
              placeholder='Días'
              value={watch('paymentDateRange') ?? ''}
              {...register('paymentDateRange', {
                min: {
                  value: 0,
                  message: 'El plazo de retraso debe ser al menos 0.'
                },
                max: {
                  value: 100,
                  message: 'El plazo de retraso no debe ser mayor a 100.'
                },
                validate: value => !isNaN(Number(value)) || 'Debe ingresar un número válido.',
                onBlur: () => {
                  const value = watch('paymentDateRange')
                  if (isNaN(Number(value))) {
                    toast.error('Debe ingresar un número válido.')
                  } else if (Number(value) < 0) {
                    toast.error('El plazo debe ser al menos 0.')
                  } else if (Number(value) > 100) {
                    toast.error('El plazo no debe ser mayor a 100.')
                  } else {
                    handlePatchCampaignField('paymentDateRange')
                  }
                }
              })}
              error={!!errors.paymentDateRange}
              helperText={errors.paymentDateRange?.message}
              sx={{ marginTop: 0 }}
            />
          </Grid>

          <Grid item xs={12} sm={6}>
            <Typography variant='h6' fontWeight='bold' sx={{ alignSelf: 'start' }}>
              % de garantía
            </Typography>

            <CustomTextField
              inputProps={{ 'data-testid': 'porcentaje-garantia' }}
              fullWidth
              digitLimit={5}
              allowPhoneChars
              readOnly={isReadOnly}
              placeholder='Inserte % de garantía'
              {...register('warranty', {
                min: {
                  value: 0.001,
                  message: 'El porcentaje debe ser al menos 0.001.'
                },
                max: {
                  value: 100,
                  message: 'El porcentaje debe ser máximo 100'
                },
                validate: value => !isNaN(Number(value)) || 'Debe ingresar un número válido.',
                onBlur: () => {
                  const value = watch('warranty')

                  if (isNaN(Number(value))) {
                    toast.error('Debe ingresar un número válido.')
                  } else if (Number(value) < 0.001) {
                    toast.error('El porcentaje debe ser al menos 0.001.')
                  } else if (Number(value) > 100) {
                    toast.error('El porcentaje debe ser máximo 100')
                  } else {
                    handlePatchCampaignField('warranty')
                  }
                }
              })}
              error={!!errors.warranty}
              helperText={errors.warranty?.message}
              sx={{ marginTop: 0 }}
            />
          </Grid>
        </Grid>
      </Grid>

      <Grid item xs={12} sm={6}>
        <Typography variant='h5' fontWeight='bold' color='primary' sx={{ alignSelf: 'start' }}>
          Configuración de pago
        </Typography>
        {initialValues?.isPermanent === undefined ? (
          <Typography variant='h6'>Seleccionar un tipo de proyecto</Typography>
        ) : initialValues.isPermanent ? (
          <PagoPerpetuo
            id={initialValues?.campaigns?.[0]?.id}
            values={initialValues?.campaigns?.[0]?.periodicPayments?.[0]}
            initialValues={initialValues?.campaigns?.[0]}
            readOnly={isReadOnly}
          />
        ) : (
          <PagoTemporal
            id={initialValues?.campaigns?.[0]?.id}
            values={initialValues?.campaigns?.[0]?.payments}
            data_testidEliminar={'eliminar-pago'}
            initialValues={initialValues?.campaigns?.[0]}
            readOnly={isReadOnly}
          />
        )}
      </Grid>

      <Divider
        sx={{
          marginTop: 6,
          marginLeft: 8,
          marginRight: 8,
          borderColor: 'divider',
          borderWidth: '1px',
          width: '90%'
        }}
      />

      <Grid
        item
        xs={12}
        sm={6}
        sx={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'start',
          height: '100%'
        }}
      >
        <Grid container sx={{ marginTop: 2 }}>
          <Grid item xs={12}>
            <Typography variant='h6' fontWeight='bold' sx={{ alignSelf: 'start' }}>
              Wallet de Recaudación de Proyecto
            </Typography>

            <CustomTextField
              inputProps={{ 'data-testid': 'wallet-recaudacion' }}
              fullWidth
              readOnly={isReadOnly}
              placeholder='Inserte la dirección de la billetera'
              {...register('recoveryWallet', {
                minLength: { value: 2, message: 'El wallet debe tener al menos 2 caracteres.' },
                maxLength: { value: 64, message: 'El wallet debe tener máximo 64 caracteres.' },
                validate: value => value.trim().length > 0 || 'El wallet no debe ser solo espacios en blanco.',
                onBlur: () => {
                  const value = watch('recoveryWallet')
                  if (!value.trim()) {
                    toast.error('El wallet de recaudación no debe ser solo espacios en blanco.')
                  } else if (value.trim().length < 2) {
                    toast.error('El wallet de recaudación debe tener al menos 2 caracteres.')
                  } else if (value.trim().length > 64) {
                    toast.error('El wallet de recaudación debe tener máximo 64 caracteres.')
                  } else {
                    handlePatchField('recoveryWallet')
                  }
                }
              })}
              error={!!errors.recoveryWallet}
              helperText={errors.recoveryWallet?.message}
              sx={{ marginTop: 2 }}
            />
          </Grid>
        </Grid>
      </Grid>
      <Grid item xs={12} sm={6}>
        <ProjectImage
          readOnly={isReadOnly}
          labelName={'Foto general de Sales information'}
          subtitle='Se permiten archivos en formato JPG o PNG. Para un mejor resultado se sugiere un tamaño de 350×350 px y un peso máximo de 5 MB.'
          type={'salesImage'}
          id={id}
          values={initialValues?.projectFileStorages}
          data_testidSubir='subir-foto-sales'
          data_testidEliminar='eliminar-foto-sales'
        />
      </Grid>
      <Divider
        sx={{
          marginTop: 4,
          marginLeft: 8,
          marginRight: 8,
          borderColor: '#e0e0e0',
          borderWidth: '1px',
          width: '90%'
        }}
      />
    </>
  )
}
