'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { Alert, Box, Button, Stack, TextField, Typography } from '@mui/material'

import { HttpClient } from '@/peticiones/client/http'

const actions = {
  verify: { title: 'Confirma tu correo', endpoint: 'validate-email', success: 'Correo confirmado.' },
  resend: { title: 'Reenviar confirmación', endpoint: 'resend-email', success: 'Revisa tu bandeja de correo.' },
  reset: { title: 'Restablece tu contraseña', endpoint: 'users/reset-password', success: 'Contraseña actualizada.' }
}

export default function AccountEmailAction({ mode, token }: {
  mode: keyof typeof actions
  token: string
}) {
  const [value, setValue] = useState('')
  const [status, setStatus] = useState<'idle' | 'sending' | 'success' | 'error'>('idle')
  const action = actions[mode]

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setStatus('sending')
    const data = mode === 'verify' ? { token } : mode === 'resend' ? { email: value } : { token, newPassword: value }
    try {
      await HttpClient.post(action.endpoint, data)
      setStatus('success')
    } catch {
      setStatus('error')
    }
  }

  return (
    <Box component='form' onSubmit={submit} sx={{ maxWidth: 440, mx: 'auto', px: 4, py: 12 }}>
      <Stack spacing={4}>
        <Typography variant='h4'>{action.title}</Typography>
        {status === 'success' ? <Alert severity='success'>{action.success}</Alert> : (
          <>
            {status === 'error' && <Alert severity='error'>No se pudo completar la solicitud. Revisa los datos o solicita un enlace nuevo.</Alert>}
            {mode !== 'verify' && (
              <TextField required label={mode === 'reset' ? 'Nueva contraseña' : 'Correo electrónico'}
                type={mode === 'reset' ? 'password' : 'email'} value={value}
                onChange={event => setValue(event.target.value)}
                inputProps={mode === 'reset' ? { minLength: 8, maxLength: 40 } : undefined} />
            )}
            <Button type='submit' variant='contained' disabled={status === 'sending'}>Continuar</Button>
          </>
        )}
        <Link href='/login'>Volver al inicio de sesión</Link>
      </Stack>
    </Box>
  )
}
