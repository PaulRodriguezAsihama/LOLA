'use client'

// React Imports
import { useState } from 'react'

// Next Imports
import Link from 'next/link'

// MUI Imports
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Typography from '@mui/material/Typography'
import IconButton from '@mui/material/IconButton'
import InputAdornment from '@mui/material/InputAdornment'
// import Checkbox from '@mui/material/Checkbox'
import Button from '@mui/material/Button'
// import FormControlLabel from '@mui/material/FormControlLabel'
import Divider from '@mui/material/Divider'

// Type Imports
import * as yup from 'yup'
import { useForm } from 'react-hook-form'
import { jwtDecode } from 'jwt-decode'
// Component Imports
import Logo from '@components/layout/shared/Logo'
import CustomTextField from '@core/components/mui/TextField'

// Config Imports
import themeConfig from '@configs/themeConfig'

// Styled Component Imports
import AuthIllustrationWrapper from './AuthIllustrationWrapper'
import { useLogin } from '@/peticiones/user'
import { useWalletChallenge, useWalletLogin } from '@/peticiones/wallet'
import { useSolanaWallet } from '@/contexts/SolanaWalletProvider'
import { LoginInput, LoginJWTResponse } from '@/types/types'
import { setAuthCredentials } from '@/utils/auth-utils'
import { yupResolver } from '@hookform/resolvers/yup'
import { Routes } from '@/configs/routes'
import { useRouter } from 'next/navigation'
import { useDispatch } from 'react-redux'
import { setUser } from '@/redux-store/slices/globalSlice'

import { toast } from 'react-toastify'

function getNormalizedRole(dataDecoded: LoginJWTResponse & { type?: string }) {
  const rawRole = dataDecoded?.role || dataDecoded?.type || ''

  return String(rawRole).trim().toUpperCase()
}

const LoginV1 = () => {
  // States
  const [isPasswordShown, setIsPasswordShown] = useState(false)
  const [walletLoading, setWalletLoading] = useState(false)
  const { mutate: login, isLoading } = useLogin()
  const { mutateAsync: requestChallenge } = useWalletChallenge()
  const { mutateAsync: walletLogin } = useWalletLogin()
  const solanaWallet = useSolanaWallet()
  const router = useRouter()
  const dispatch = useDispatch()

  // Hooks

  const handleClickShowPassword = () => setIsPasswordShown(show => !show)

  /** Inicia el flujo OAuth 2.0 contra el backend, que devuelve el token en /auth/callback */
  function handleGoogleLogin() {
    const base = (process.env.NEXT_PUBLIC_REST_API_ENDPOINT ?? '').replace(/\/+$/, '')

    if (!base) {
      toast.error('Falta configurar NEXT_PUBLIC_REST_API_ENDPOINT')
      return
    }

    const state = Math.random().toString(36).slice(2)
    window.location.href = `${base}/auth/google?state=${encodeURIComponent(state)}`
  }

  const loginFormSchema = yup.object().shape({
    email: yup
      .string()
      .trim()
      .email('Formato de Email requerido')
      .required('Email requerido')
      .test('is-valid-email', 'El correo debe tener un dominio válido (.com)', value =>
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value || '')
      ),
    password: yup.string().required('Contraseña requerida'),
    isAdmin: yup.boolean().default(true)
  })

  const {
    register,
    handleSubmit,
    formState: { errors }
  } = useForm<LoginInput>({
    resolver: yupResolver(loginFormSchema),
    defaultValues: {
      email: '',
      password: ''
      // admin: true
    }
  })

  function onSubmit({ email, password }: LoginInput) {
    login(
      {
        email,
        password,
        isAdmin: true
      },
      {
        onSuccess: data => {
          const dataDecoded: LoginJWTResponse & { type?: string } = jwtDecode(data?.token)
          const normalizedRole = getNormalizedRole(dataDecoded)

          if (data?.token) {
            if (normalizedRole === 'ADM' || normalizedRole === 'ADMIN' || normalizedRole === 'SUPER') {
              setAuthCredentials(data?.token)
              dispatch(setUser({ id: dataDecoded?.id, role: dataDecoded?.role }))
              router.replace(Routes.dashboards)
              return
            } else if (normalizedRole === 'USER') {
              if (data?.verificationState == 'accepted') {
                setAuthCredentials(data?.token)
                dispatch(setUser({ id: dataDecoded?.id, role: dataDecoded?.role }))
                router.replace('/dashboards/mis-inversiones')
                return
              } else if (data?.verificationState == 'no-requested') {
                toast.warning('No solicitó su verificación')
              } else {
                toast.warning('Cuenta no verificada')
              }
            }
          }
        },
        onError: (error: any) => {
          return error
        }
      }
    )
  }

  /** Connect Solana wallet, sign challenge, and login */
  async function handleWalletLogin() {
    setWalletLoading(true)
    try {
      // 1. Disconnect first to force the Phantom account picker (so user can choose
      //    a different account than the one previously connected)
      try {
        solanaWallet.disconnect()
      } catch {
        // ignore disconnect errors
      }
      // Small delay so Phantom registers the disconnect
      await new Promise(r => setTimeout(r, 300))

      // 2. Connect wallet — returns the publicKey directly (avoids React state timing)
      const walletAddress = await solanaWallet.connect()
      if (!walletAddress) {
        toast.error('No se pudo conectar la billetera')
        return
      }

      // 3. Request challenge from backend
      const { challenge, nonce } = await requestChallenge({ walletAddress })

      // 4. Sign the challenge
      const signatureBytes = await solanaWallet.signMessage(challenge)
      if (!signatureBytes) {
        toast.error('Firma rechazada por la billetera')
        return
      }

      // 5. Submit signed challenge
      const signatureArray = Array.from(signatureBytes)
      const data = await walletLogin({ walletAddress, signature: signatureArray, nonce })

      // 6. Process JWT (same as email login)
      if (data?.token) {
        const dataDecoded: LoginJWTResponse & { type?: string } = jwtDecode(data.token)
        const normalizedRole = getNormalizedRole(dataDecoded)

        if (normalizedRole === 'ADM' || normalizedRole === 'ADMIN' || normalizedRole === 'SUPER') {
          setAuthCredentials(data.token)
          dispatch(setUser({ id: dataDecoded?.id, role: dataDecoded?.role }))
          router.replace(Routes.dashboards)
        } else {
          // Wallet users are auto-verified (emailVerified = true)
          setAuthCredentials(data.token)
          dispatch(setUser({ id: dataDecoded?.id, role: dataDecoded?.role }))
          router.replace('/dashboards/mis-inversiones')
        }
      }
    } catch (err: any) {
      if (err?.message === 'Connection rejected') {
        toast.warning('Conexión rechazada')
      } else if (err?.message?.includes('No Solana wallet found')) {
        toast.error('No se encontró billetera Solana. Instala Phantom o Backpack.')
      } else {
        toast.error(err?.message || 'Error al iniciar sesión con wallet')
      }
    } finally {
      setWalletLoading(false)
    }
  }

  return (
    <AuthIllustrationWrapper>
      <Card className='flex flex-col sm:is-[450px]'>
        <CardContent className='sm:!p-12'>
          <Link href={'/'} className='flex justify-center mbe-6'>
            <Logo />
          </Link>
          <div className='flex flex-col gap-1 mbe-6'>
            <Typography align='center' variant='h4'>{`Bienvenido a ${themeConfig.templateName}!`}</Typography>
            {/* <Typography align='center'>
              Please connect your wallet to sign in to your account and start the adventure
            </Typography> */}
          </div>
          <form noValidate autoComplete='off' onSubmit={handleSubmit(onSubmit)} className='flex flex-col gap-6'>
            <CustomTextField
              autoFocus
              fullWidth
              label='Email'
              placeholder='Ingresa tu correo'
              {...register('email')}
              error={Boolean(errors.email)}
              helperText={errors.email?.message}
            />
            <CustomTextField
              fullWidth
              label='Contraseña'
              placeholder='············'
              id='outlined-adornment-password'
              type={isPasswordShown ? 'text' : 'password'}
              {...register('password')}
              error={Boolean(errors.password)}
              helperText={errors.password?.message}
              InputProps={{
                endAdornment: (
                  <InputAdornment position='end'>
                    <IconButton edge='end' onClick={handleClickShowPassword} onMouseDown={e => e.preventDefault()}>
                      <i className={isPasswordShown ? 'tabler-eye-off' : 'tabler-eye'} />
                    </IconButton>
                  </InputAdornment>
                )
              }}
            />
            <div className='flex justify-between items-center gap-x-3 gap-y-1 flex-wrap'>
              {/* <FormControlLabel control={<Checkbox />} label='Recordarme' /> */}
              <Link href="/forgot-password">
                <Typography className='text-end' color='primary'>
                  ¿Olvidó su contraseña?
                </Typography>
              </Link>
            </div>
            <Button className='' fullWidth variant='contained' type='submit' disabled={isLoading}>
              {isLoading ? 'Cargando...' : 'Login'}
            </Button>



            <Button
              fullWidth
              variant='outlined'
              color='primary'
              onClick={handleGoogleLogin}
              startIcon={<i className='tabler-brand-google' />}
            >
              Iniciar sesión con Google
            </Button>
            <Link href='/validate/resend'>Reenviar correo de confirmación</Link>
            <div className='flex items-center gap-4'>
              <Divider className='flex-1' />
              <Typography variant='caption' color='text.secondary'>o</Typography>
              <Divider className='flex-1' />
            </div>
            <Button
              fullWidth
              variant='outlined'
              color='primary'
              disabled={walletLoading}
              onClick={handleWalletLogin}
              startIcon={<i className='tabler-wallet' />}
            >
              {walletLoading
                ? 'Conectando billetera...'
                : solanaWallet.connected
                  ? `Wallet: ${solanaWallet.publicKey?.slice(0, 4)}...${solanaWallet.publicKey?.slice(-4)}`
                  : 'Conectar Wallet Solana'}
            </Button>
            <Typography align='center' variant='caption' color='text.secondary'>
              Phantom, Backpack u otra billetera Solana
            </Typography>
          </form>
        </CardContent>
      </Card>
    </AuthIllustrationWrapper>
  )
}

export default LoginV1
