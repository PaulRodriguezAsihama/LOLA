'use client'

// React Imports
import { Suspense } from 'react'

// Next Imports
import { useRouter, useSearchParams } from 'next/navigation'

// MUI Imports
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'

// Config Imports
import { Routes } from '@/configs/routes'

const ERROR_MESSAGES: Record<string, string> = {
  invalid_grant: 'Google rechazó el inicio de sesión o el código ya había sido usado.',
  access_denied: 'Cancelaste el consentimiento en Google.',
  missing_token: 'No se recibió el token de autenticación.',
  invalid_token: 'El token de autenticación no es válido.',
  oauth_failed: 'No se pudo completar el inicio de sesión con Google.',
  state_mismatch: 'La solicitud de inicio de sesión no es válida. Inténtalo de nuevo.',
}

const AuthErrorContent = () => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const rawError = searchParams.get('error') ?? 'oauth_failed'

  // El backend puede reenviar un código OAuth conocido o el mensaje crudo.
  const errorCode = rawError.toLowerCase().replace(/[\s/]+/g, '_')
  const message =
    ERROR_MESSAGES[rawError] ??
    ERROR_MESSAGES[errorCode] ??
    ERROR_MESSAGES.oauth_failed

  return (
    <Card className='flex flex-col sm:is-[450px]'>
      <CardContent className='flex flex-col items-center gap-4 sm:!p-12 text-center'>
        <i className='tabler-alert-circle text-5xl text-error' />
        <Typography variant='h4'>No pudimos iniciar sesión</Typography>
        <Typography color='text.secondary'>{message}</Typography>
        <Button variant='contained' onClick={() => router.replace(Routes.login)}>
          Volver a intentar
        </Button>
      </CardContent>
    </Card>
  )
}

const AuthError = () => (
  <Suspense fallback={null}>
    <AuthErrorContent />
  </Suspense>
)

export default AuthError
