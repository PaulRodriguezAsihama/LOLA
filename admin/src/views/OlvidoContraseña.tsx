'use client'

import Link from 'next/link'

import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'

import DirectionalIcon from '@components/DirectionalIcon'
import Logo from '@components/layout/shared/Logo'
import CustomTextField from '@core/components/mui/TextField'
import * as yup from 'yup'
import AuthIllustrationWrapper from './AuthIllustrationWrapper'
import { useForgetPasswordMutation } from '@/peticiones/user'
import { useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'

const schema = yup.object().shape({
  email: yup
    .string()
    .email('El formato del correo electrónico proporcionado no es válido')
    .required('Por favor, ingrese un correo electrónico válido')
    .test('is-valid-email', 'El correo debe tener un dominio válido (.com)', value =>
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value || ''))
})

const ForgotPassword = () => {
  const {
    register,
    handleSubmit,

    formState: { errors }
  } = useForm<{ email: string }>({ resolver: yupResolver(schema) })

  // Hooks
  const { mutate: forgetPassword, isLoading } = useForgetPasswordMutation()
  function handleEmailSubmit({ email }: { email: string }) {
    forgetPassword({
      email,
      isAdmin: true
    })
  }

  return (
    <AuthIllustrationWrapper>
      <Card className='flex flex-col sm:is-[450px]'>
        <CardContent className='sm:!p-12'>
          <Link href={'/'} className='flex justify-center mbe-6'>
            <Logo />
          </Link>
          <div className='flex flex-col gap-1 mbe-6'>
            <Typography align='center' variant='h4'>
              Contraseña olvidada 🔒
            </Typography>
            <Typography align='center'>
              Ingrese su correo y nosotros le enviaremos uno para que pueda restablecer su contraseña
            </Typography>
          </div>
          <form onSubmit={handleSubmit(handleEmailSubmit)} className='flex flex-col gap-6'>
            <CustomTextField
              {...register('email')}
              fullWidth
              label='Email'
              placeholder='Ingrese su correo'
              error={Boolean(errors.email)}
              helperText={errors.email?.message}
            />
            <Button fullWidth variant='contained' type='submit' disabled={isLoading}>
              {isLoading ? 'Enviando...' : 'Enviar correo'}
            </Button>
            <Typography className='flex justify-center items-center' color='primary'>
              <Link href={'/login'} className='flex items-center gap-1.5'>
                <DirectionalIcon
                  ltrIconClass='tabler-chevron-left'
                  rtlIconClass='tabler-chevron-right'
                  className='text-xl'
                />
                <span>Regresar a Inicio de Sesión</span>
              </Link>
            </Typography>
          </form>
        </CardContent>
      </Card>
    </AuthIllustrationWrapper>
  )
}

export default ForgotPassword
