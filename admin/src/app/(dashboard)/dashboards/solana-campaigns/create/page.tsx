'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Grid from '@mui/material/Grid'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import CardHeader from '@mui/material/CardHeader'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import TextField from '@mui/material/TextField'
import MenuItem from '@mui/material/MenuItem'
import CircularProgress from '@mui/material/CircularProgress'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import { useForm, Controller } from 'react-hook-form'
import { useCreateSolanaCampaignMutation } from '@/peticiones/solanaCampaigns'
import { useSolanaProjectsQuery } from '@/peticiones/solanaProjects'
import { useCampaignTemplatesQuery } from '@/peticiones/campaignTemplates'
import { usePlatformRegistryQuery } from '@/peticiones/platformRegistry'
import SolanaWalletConnector from '@/components/shared/SolanaWalletConnector'
import { jwtDecode } from 'jwt-decode'
import Cookies from 'js-cookie'
import type { CreateSolanaCampaignInput } from '@/types/solana-types'
import type { LoginJWTResponse } from '@/types/types'
import '../../../../globals.css'

type FormValues = {
  projectId: string
  templateId: string
  name: string
  description: string
  fundingGoal: string
  minFundingGoal: string
  startDate: string
  endDate: string
  authority: string
  platformId: string
}

const CreateSolanaCampaignPage = () => {
  const router = useRouter()
  const { projects, isLoading: projectsLoading } = useSolanaProjectsQuery()
  const { templates, isLoading: templatesLoading } = useCampaignTemplatesQuery()
  const { registry, isLoading: registryLoading } = usePlatformRegistryQuery()
  const { mutate: createCampaign, isLoading: isCreating } = useCreateSolanaCampaignMutation()

  const [authority, setAuthority] = useState('')
  const [isAuthorized, setIsAuthorized] = useState<boolean | null>(null)

  useEffect(() => {
    const cookies = Cookies.get('AUTH_CRED')
    if (!cookies) {
      return
    }

    try {
      const token = JSON.parse(cookies)['token']
      const decoded: LoginJWTResponse = jwtDecode(token)
      const role = (decoded.role || decoded.type || '').toString().toUpperCase()
      setIsAuthorized(role === 'SUPER')
    } catch {
      setIsAuthorized(false)
    }
  }, [])

  const {
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({
    defaultValues: {
      projectId: '',
      templateId: '',
      name: '',
      description: '',
      fundingGoal: '',
      minFundingGoal: '',
      startDate: '',
      endDate: '',
      authority: '',
      platformId: '',
    },
  })

  // Set platformId from registry once loaded
  useEffect(() => {
    if (registry?.platformId) {
      setValue('platformId', registry.platformId)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [registry?.platformId])

  // Set authority when wallet connects
  useEffect(() => {
    if (authority) {
      setValue('authority', authority)
    }
  }, [authority, setValue])

  const onSubmit = (data: FormValues) => {
    const input: CreateSolanaCampaignInput = {
      projectId: data.projectId,
      templateId: data.templateId,
      name: data.name.trim(),
      description: data.description?.trim() || undefined,
      fundingGoal: parseInt(data.fundingGoal, 10),
      minFundingGoal: data.minFundingGoal ? parseInt(data.minFundingGoal, 10) : undefined,
      startDate: new Date(data.startDate).toISOString(),
      endDate: new Date(data.endDate).toISOString(),
      authority: data.authority.trim(),
      platformId: data.platformId.trim(),
    }

    createCampaign(input, {
      onSuccess: (campaign) => {
        router.push(`/dashboards/solana-campaigns/${campaign.campaignId}`)
      },
    })
  }

  const isLoading = projectsLoading || templatesLoading || registryLoading

  if (isAuthorized === false) {
    return (
      <Grid container spacing={6}>
        <Grid item xs={12}>
          <Alert severity='warning'>
            No tienes permisos para acceder a esta p&aacute;gina. Solo el superadmin puede gestionar campa&ntilde;as Solana.{' '}
            <Link href='/dashboards/solana-campaigns'>Volver al listado</Link>
          </Alert>
        </Grid>
      </Grid>
    )
  }

  if (isAuthorized === null) {
    return (
      <Box display='flex' justifyContent='center' p={8}>
        <CircularProgress />
      </Box>
    )
  }

  return (
    <Grid container spacing={6}>
      <Grid item xs={12}>
        <Typography variant='h4' fontWeight='bold'>
          Nueva Campaña Solana
        </Typography>
        <Typography variant='body1' color='text.secondary' sx={{ mt: 1 }}>
          Complete los detalles para crear una nueva campaña en Solana. La campaña se creará en estado
          &quot;Borrador&quot; y podrá activarse después.
        </Typography>
      </Grid>

      <Grid item xs={12}>
        <Card>
          <CardHeader title='Conexión de Wallet' />
          <CardContent>
            <SolanaWalletConnector
              onConnect={(addr) => {
                setAuthority(addr)
                setValue('authority', addr)
              }}
              onDisconnect={() => {
                setAuthority('')
                setValue('authority', '')
              }}
            />
            {authority && (
              <Alert severity='success' sx={{ mt: 2 }}>
                Wallet conectada como autoridad de la campaña.
              </Alert>
            )}
            <Alert severity='info' sx={{ mt: 2 }}>
              Si no tiene Phantom, puede ingresar manualmente la dirección de wallet en el campo &quot;Autoridad (Wallet)&quot; más abajo.
            </Alert>
          </CardContent>
        </Card>
      </Grid>

      <Grid item xs={12}>
        <Card>
          <CardHeader title='Configuración de Campaña' />
          <CardContent>
            {isLoading ? (
              <Box display='flex' justifyContent='center' p={4}>
                <CircularProgress />
              </Box>
            ) : (
              <form onSubmit={handleSubmit(onSubmit)}>
                <Grid container spacing={4}>
                  {/* Proyecto */}
                  <Grid item xs={12} md={6}>
                    <Controller
                      name='projectId'
                      control={control}
                      rules={{ required: 'Debe seleccionar un proyecto' }}
                      render={({ field }) => (
                        <TextField
                          {...field}
                          select
                          fullWidth
                          label='Proyecto Solana'
                          error={!!errors.projectId}
                          helperText={errors.projectId?.message}
                        >
                          {projects.length === 0 ? (
                            <MenuItem disabled value=''>
                              No hay proyectos disponibles
                            </MenuItem>
                          ) : (
                            projects.map((p) => (
                              <MenuItem key={p.projectId} value={p.projectId}>
                                {p.name} ({p.symbol})
                              </MenuItem>
                            ))
                          )}
                        </TextField>
                      )}
                    />
                  </Grid>

                  {/* Template */}
                  <Grid item xs={12} md={6}>
                    <Controller
                      name='templateId'
                      control={control}
                      rules={{ required: 'Debe seleccionar una plantilla' }}
                      render={({ field }) => (
                        <TextField
                          {...field}
                          select
                          fullWidth
                          label='Plantilla de Campaña'
                          error={!!errors.templateId}
                          helperText={errors.templateId?.message}
                        >
                          {templates.length === 0 ? (
                            <MenuItem disabled value=''>
                              No hay plantillas disponibles
                            </MenuItem>
                          ) : (
                            templates.map((t) => (
                              <MenuItem key={t.templateId} value={t.templateId}>
                                {t.name} ({t.campaignType})
                              </MenuItem>
                            ))
                          )}
                        </TextField>
                      )}
                    />
                  </Grid>

                  {/* Nombre */}
                  <Grid item xs={12} md={6}>
                    <Controller
                      name='name'
                      control={control}
                      rules={{
                        required: 'El nombre es requerido',
                        minLength: { value: 3, message: 'Mínimo 3 caracteres' },
                        maxLength: { value: 255, message: 'Máximo 255 caracteres' },
                      }}
                      render={({ field }) => (
                        <TextField
                          {...field}
                          fullWidth
                          label='Nombre de la Campaña'
                          placeholder='Ej: Campaña de Financiamiento'
                          error={!!errors.name}
                          helperText={errors.name?.message}
                        />
                      )}
                    />
                  </Grid>

                  {/* Descripción */}
                  <Grid item xs={12} md={6}>
                    <Controller
                      name='description'
                      control={control}
                      render={({ field }) => (
                        <TextField
                          {...field}
                          fullWidth
                          multiline
                          minRows={2}
                          maxRows={4}
                          label='Descripción (opcional)'
                          placeholder='Describa el propósito de la campaña'
                        />
                      )}
                    />
                  </Grid>

                  {/* Funding Goal */}
                  <Grid item xs={12} md={6}>
                    <Controller
                      name='fundingGoal'
                      control={control}
                      rules={{
                        required: 'La meta de financiamiento es requerida',
                        validate: (v) => !isNaN(Number(v)) || 'Debe ser un número',
                        min: { value: 1, message: 'Debe ser al menos 1' },
                      }}
                      render={({ field }) => (
                        <TextField
                          {...field}
                          fullWidth
                          type='number'
                          label='Meta de Financiamiento (USDT)'
                          placeholder='Ej: 50000'
                          error={!!errors.fundingGoal}
                          helperText={errors.fundingGoal?.message}
                        />
                      )}
                    />
                  </Grid>

                  {/* Min Funding Goal */}
                  <Grid item xs={12} md={6}>
                    <Controller
                      name='minFundingGoal'
                      control={control}
                      rules={{
                        validate: (v) =>
                          v === '' || !isNaN(Number(v)) || 'Debe ser un número',
                      }}
                      render={({ field }) => (
                        <TextField
                          {...field}
                          fullWidth
                          type='number'
                          label='Meta Mínima (USDT, opcional)'
                          placeholder='Ej: 37500'
                          error={!!errors.minFundingGoal}
                          helperText={errors.minFundingGoal?.message}
                        />
                      )}
                    />
                  </Grid>

                  {/* Start Date */}
                  <Grid item xs={12} md={6}>
                    <Controller
                      name='startDate'
                      control={control}
                      rules={{ required: 'La fecha de inicio es requerida' }}
                      render={({ field }) => (
                        <TextField
                          {...field}
                          fullWidth
                          type='datetime-local'
                          label='Fecha de Inicio'
                          InputLabelProps={{ shrink: true }}
                          error={!!errors.startDate}
                          helperText={errors.startDate?.message}
                        />
                      )}
                    />
                  </Grid>

                  {/* End Date */}
                  <Grid item xs={12} md={6}>
                    <Controller
                      name='endDate'
                      control={control}
                      rules={{
                        required: 'La fecha de fin es requerida',
                        validate: (v, values) =>
                          !values.startDate ||
                          new Date(v) > new Date(values.startDate) ||
                          'La fecha de fin debe ser posterior a la de inicio',
                      }}
                      render={({ field }) => (
                        <TextField
                          {...field}
                          fullWidth
                          type='datetime-local'
                          label='Fecha de Fin'
                          InputLabelProps={{ shrink: true }}
                          error={!!errors.endDate}
                          helperText={errors.endDate?.message}
                        />
                      )}
                    />
                  </Grid>

                  {/* Authority */}
                  <Grid item xs={12} md={6}>
                    <Controller
                      name='authority'
                      control={control}
                      rules={{ required: 'La dirección de autoridad es requerida' }}
                      render={({ field }) => (
                        <TextField
                          {...field}
                          fullWidth
                          label='Autoridad (Wallet)'
                          placeholder='Ingrese la dirección de wallet Solana'
                          error={!!errors.authority}
                          helperText={
                            errors.authority?.message ||
                            'Ingrese la dirección de wallet Solana manualmente o conéctela arriba. Ej: 3wVG5fCZkPxtPuxHN1a7hM29fTAjXwmqwkPiQZA7ao8X'
                          }
                        />
                      )}
                    />
                  </Grid>

                  {/* Platform ID */}
                  <Grid item xs={12} md={6}>
                    <Controller
                      name='platformId'
                      control={control}
                      rules={{ required: 'El ID de plataforma es requerido' }}
                      render={({ field }) => (
                        <TextField
                          {...field}
                          fullWidth
                          label='ID de Plataforma'
                          placeholder='Se autocompleta desde Platform Registry'
                          error={!!errors.platformId}
                          helperText={errors.platformId?.message || 'Se autocompleta desde Platform Registry'}
                          disabled
                        />
                      )}
                    />
                  </Grid>

                  {/* Submit */}
                  <Grid item xs={12} display='flex' gap={2} justifyContent='flex-end'>
                    <Button
                      variant='tonal'
                      onClick={() => router.back()}
                      disabled={isCreating}
                    >
                      Cancelar
                    </Button>
                    <Button
                      type='submit'
                      variant='contained'
                      disabled={isCreating}
                      startIcon={isCreating ? <CircularProgress size={20} color='inherit' /> : <i className='tabler-plus' />}
                    >
                      {isCreating ? 'Creando...' : 'Crear Campaña'}
                    </Button>
                  </Grid>
                </Grid>
              </form>
            )}
          </CardContent>
        </Card>
      </Grid>
    </Grid>
  )
}

export default CreateSolanaCampaignPage
