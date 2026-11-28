'use client'

// React Imports
import { useState } from 'react'

// MUI Imports
import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import CardContent from '@mui/material/CardContent'
import Grid from '@mui/material/Grid'
import InputAdornment from '@mui/material/InputAdornment'
import IconButton from '@mui/material/IconButton'
import Button from '@mui/material/Button'

//Component Imports
import CustomTextField from '@core/components/mui/TextField'
import { CircularProgress, Typography } from '@mui/material'
import { useChangePasswordMutation } from '@/peticiones/user'
import { useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'

interface FormValues {
  oldPassword: string
  newPassword: string
  passwordConfirmation: string
}

const changePasswordSchema = yup.object().shape({
  oldPassword: yup.string().required('La contraseña actual es obligatoria'),
  newPassword: yup.string().required('La nueva contraseña es obligatoria').min(8, 'La contraseña debe tener al menos 8 caracteres'),
  passwordConfirmation: yup
    .string()
    .oneOf([yup.ref('newPassword')], 'Las contraseñas no coinciden')
    .required('¡Por favor confirme la contraseña!')
})

const ChangePasswordCard = () => {
  // States
  const { mutate: changePassword, isLoading: loading } = useChangePasswordMutation()
  const [isCurrentPasswordShown, setIsCurrentPasswordShown] = useState(false)
  const [isConfirmPasswordShown, setIsConfirmPasswordShown] = useState(false)
  const [isNewPasswordShown, setIsNewPasswordShown] = useState(false)

  const handleClickShowCurrentPassword = () => {
    setIsCurrentPasswordShown(!isCurrentPasswordShown)
  }

  const {
    register,
    handleSubmit,


    formState: { errors }
  } = useForm<FormValues>({
    resolver: yupResolver(changePasswordSchema)
  })

  async function onSubmit(values: FormValues) {
    changePassword({
      oldPassword: values.oldPassword,
      newPassword: values.newPassword
    })
  }

  return (
    <Card>
      <CardHeader title='Cambiar contraseña' />
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)}>
          <Grid container spacing={6}>
            <Grid item xs={12} sm={6}>
              <CustomTextField
                fullWidth
                label='Contraseña Actual'
                {...register('oldPassword')}
                type={isCurrentPasswordShown ? 'text' : 'password'}
                placeholder='············'
                InputProps={{
                  endAdornment: (
                    <InputAdornment position='end'>
                      <IconButton edge='end' onClick={handleClickShowCurrentPassword}>
                        <i className={isCurrentPasswordShown ? 'tabler-eye-off' : 'tabler-eye'} />
                      </IconButton>
                    </InputAdornment>
                  )
                }}
                error={Boolean(errors.oldPassword)}
                helperText={errors.oldPassword?.message}
              />
            </Grid>
          </Grid>
          <Grid container className='mbs-0' spacing={6}>
            <Grid item xs={12} sm={6}>
              <CustomTextField
                fullWidth
                label='Nueva Contraseña'
                {...register('newPassword')}
                type={isNewPasswordShown ? 'text' : 'password'}
                placeholder='············'
                InputProps={{
                  endAdornment: (
                    <InputAdornment position='end'>
                      <IconButton edge='end' onClick={() => setIsNewPasswordShown(!isNewPasswordShown)}>
                        <i className={isNewPasswordShown ? 'tabler-eye-off' : 'tabler-eye'} />
                      </IconButton>
                    </InputAdornment>
                  )
                }}
                error={Boolean(errors.newPassword)}
                helperText={errors.newPassword?.message}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <CustomTextField
                fullWidth
                label='Confirmar nueva contraseña'
                type={isConfirmPasswordShown ? 'text' : 'password'}
                {...register('passwordConfirmation')}
                placeholder='············'
                InputProps={{
                  endAdornment: (
                    <InputAdornment position='end'>
                      <IconButton edge='end' onClick={() => setIsConfirmPasswordShown(!isConfirmPasswordShown)}>
                        <i className={isConfirmPasswordShown ? 'tabler-eye-off' : 'tabler-eye'} />
                      </IconButton>
                    </InputAdornment>
                  )
                }}
                error={Boolean(errors.passwordConfirmation)}
                helperText={errors.passwordConfirmation?.message}
              />
            </Grid>
            <Grid item xs={12} className='flex flex-col gap-4'>
              <Typography variant='h6'>Requerimientos de contraseña:</Typography>
              <div className='flex flex-col gap-4'>
                <div className='flex items-center gap-2.5'>
                  <i className='tabler-circle-filled text-[8px]' />
                  Mínimo 8 caracteres
                </div>
                <div className='flex items-center gap-2.5'>
                  <i className='tabler-circle-filled text-[8px]' />
                  *Si inició sesión con Google debe restablecer su contraseña
                </div>
              </div>
            </Grid>
            <Grid item xs={12} className='flex gap-4'>
              <Button
                variant='contained'
                type='submit'
                disabled={loading}
              >
                {loading ? <CircularProgress /> : 'Guardar Cambios'}
              </Button>
            </Grid>
          </Grid>
        </form>
      </CardContent>
    </Card>
  )
}

export default ChangePasswordCard
