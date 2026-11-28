'use client'

// React Imports
import { useStoredImage } from '@/hooks/useStoredImage'

import { useEffect } from 'react'

// MUI Imports
import Grid from '@mui/material/Grid'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
// import MenuItem from '@mui/material/MenuItem'
// import Chip from '@mui/material/Chip'
// import type { SelectChangeEvent } from '@mui/material/Select'

// Component Imports
import CustomTextField from '@core/components/mui/TextField'
import { Manager } from '@/types/types'
import { useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import { detallescuentaValidationSchema } from './detallescuenta-validation-schema'
import { useUpdateUserMutation } from '@/peticiones/user'
import { toast } from 'react-toastify'
import { styled } from '@mui/material'

type Data = {
  name: string
  lastName: string
  homeAddress: string
  region: string
  phone: string
  email: string
}

// Vars

const defaultValues: Data = {
  name: '',
  lastName: '',
  homeAddress: '',
  region: '',
  phone: '',
  email: ''
}
const ImageBox = styled('div')(({ theme }) => ({
  width: '150px',
  height: '150px',
  borderRadius: theme.shape.borderRadius,
  backgroundColor: '#f5f5f5',
  border: `1px solid ${theme.palette.divider}`,
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'center',
  overflow: 'hidden'
}))

const FilePreview = styled('img')({
  width: '100%',
  height: '100%',
  objectFit: 'cover'
})
const getInitialValues = (initialValues?: Manager) => {
  if (!initialValues) {
    return defaultValues
  }

  return {
    ...initialValues,
    name: initialValues.name || '',
    lastName: initialValues.lastName || '',
    homeAddress: initialValues.homeAddress || '',
    region: initialValues.region || '',
    phone: initialValues.phone || '',
    email: initialValues.email || ''
  }
}

const DetallesCuenta = ({ initialValues }: { initialValues: Manager | undefined }) => {
  const file = useStoredImage(initialValues?.profile?.linkFile, true)
  const {
    mutate: updateUser
    // isLoading: loadingUser
  } = useUpdateUserMutation()

  const onSubmit = (data: Data) => {
    if (!initialValues) return
    const changedValues: Partial<Data> = {}
    Object.keys(data).forEach(key => {
      const newValue = data[key as keyof Data]
      const oldValue = initialValues[key as keyof Manager]

      if (typeof newValue === 'object' && typeof oldValue === 'object') {
        if (JSON.stringify(newValue) !== JSON.stringify(oldValue)) {
          changedValues[key as keyof Data] = newValue
        }
      } else if (newValue !== oldValue) {
        changedValues[key as keyof Data] = newValue
      }
    })

    if (Object.keys(changedValues).length === 0) {
      toast.info('No se realizaron cambios')
      return
    }
    updateUser({
      id: initialValues.id,
      input: changedValues
    })
  }
  const {
    register,
    handleSubmit,
    reset,

    formState: { errors }
  } = useForm<Data>({
    // shouldUnregister: true,
    //@ts-ignore
    defaultValues: getInitialValues(initialValues),
    //@ts-ignore
    resolver: yupResolver(detallescuentaValidationSchema)
  })
  useEffect(() => {
    if (initialValues) {
      reset(getInitialValues(initialValues))
    }
  }, [initialValues, reset])

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <Card>
        <CardContent className='mbe-4'>
          <div className='flex max-sm:flex-col items-center gap-6'>
            <ImageBox>
              {file ? (
                <FilePreview src={file} alt='Imagen de perfil' />
              ) : (
                <Typography color='text.disabled'>Sin imagen</Typography>
              )}
            </ImageBox>
            <div className='flex flex-grow flex-col gap-4'>
              <div className='flex flex-col sm:flex-row gap-4'></div>
              <Typography>Imagen de perfil</Typography>
            </div>
          </div>
        </CardContent>
        <CardContent>
          <Grid container spacing={6}>
            <Grid item xs={12} sm={6}>
              <CustomTextField
                fullWidth
                label='Nombre'
                {...register('name')}
                error={!!errors.name}
                helperText={errors.name?.message}
                readOnly
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <CustomTextField
                fullWidth
                label='Apellido'
                {...register('lastName')}
                error={!!errors.lastName}
                helperText={errors.lastName?.message}
                readOnly
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <CustomTextField
                fullWidth
                label='Email'
                {...register('email')}
                error={!!errors.email}
                helperText={errors.email?.message}
                readOnly
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <CustomTextField
                fullWidth
                label='Dirección'
                {...register('homeAddress')}
                error={!!errors.homeAddress}
                helperText={errors.homeAddress?.message}
                readOnly
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <CustomTextField
                fullWidth
                label='Teléfono'
                {...register('phone')}
                error={!!errors.phone}
                helperText={errors.phone?.message}
                allowPhoneChars
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <CustomTextField
                fullWidth
                label='Región'
                {...register('region')}
                error={!!errors.region}
                helperText={errors.region?.message}
                readOnly
              />
            </Grid>

            <Grid item xs={12} className='flex gap-4 flex-wrap'>
              <Button variant='contained' type='submit'>
                Guardar Cambios
              </Button>
            </Grid>
          </Grid>
        </CardContent>
      </Card>
    </form>
  )
}

export default DetallesCuenta
