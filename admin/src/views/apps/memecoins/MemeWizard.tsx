'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import Grid from '@mui/material/Grid'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import CardHeader from '@mui/material/CardHeader'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import TextField from '@mui/material/TextField'
import MenuItem from '@mui/material/MenuItem'
import Stepper from '@mui/material/Stepper'
import Step from '@mui/material/Step'
import StepLabel from '@mui/material/StepLabel'
import CircularProgress from '@mui/material/CircularProgress'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Link from '@mui/material/Link'
import NextLink from 'next/link'
import { useForm, Controller } from 'react-hook-form'
import { useLaunchMemeMutation, toMicroUsdt } from '@/peticiones/memeLaunch'
import { useCampaignTemplatesQuery } from '@/peticiones/campaignTemplates'
import { usePlatformRegistryQuery } from '@/peticiones/platformRegistry'
import SolanaWalletConnector from '@/components/shared/SolanaWalletConnector'
import {createMemeMint} from '@/peticiones/memeMint'
import {toast} from 'react-toastify'

export const MEME_DEFAULTS = {
  name: 'VacaCoin',
  symbol: 'VACA',
  tagline: 'La vaquita más degen de Solana — 50 vacas reales detrás del meme',
  supply: 1000000000,
  decimals: 6,
  goalUsd: 60000,
  softCapUsd: 30000,
  /** Editable. Default 210 days (~7 months, engorde cycle). */
  durationDays: 210,
  collateralPct: 20,
  herdCount: 50,
  herdAvgPriceUsd: 1200,
}

type FormValues = {
  name: string
  symbol: string
  tagline: string
  mascotImage: string
  xHandle: string
  telegram: string
  supply: string
  goalUsd: string
  softCapUsd: string
  durationDays: string
  collateralPct: string
  templateId: string
  authority: string
  platformId: string
  collateralMint: string
}

const steps = ['Identidad meme', 'Números del launch', 'Revisar y lanzar']

const MemeWizard = () => {
  const router = useRouter()
  const [activeStep, setActiveStep] = useState(0)
  const [authority, setAuthority] = useState('')
  const [launchedSlug, setLaunchedSlug] = useState<string | null>(null)
  const [launchedProjectId, setLaunchedProjectId] = useState<string | null>(null)
  const [launchedCampaignId, setLaunchedCampaignId] = useState<string | null>(null)
  const [launchedSupply, setLaunchedSupply] = useState<number | null>(null)
  const [mintAddress, setMintAddress] = useState<string | null>(null)
  const [mintStatus, setMintStatus] = useState<string | null>(null)
  const [mintError, setMintError] = useState<string | null>(null)
  const [isMinting, setIsMinting] = useState(false)
  const { templates, isLoading: templatesLoading } = useCampaignTemplatesQuery()
  const { registry, isLoading: registryLoading } = usePlatformRegistryQuery()
  const { mutate: launchMeme, isLoading: isLaunching } = useLaunchMemeMutation()

  const memeWebBase =
    process.env.NEXT_PUBLIC_MEME_WEB_URL?.replace(/\/$/, '') ?? 'http://localhost:3001'

  const {
    control,
    handleSubmit,
    setValue,
    watch,
    trigger,
    formState: { errors },
  } = useForm<FormValues>({
    defaultValues: {
      name: MEME_DEFAULTS.name,
      symbol: MEME_DEFAULTS.symbol,
      tagline: MEME_DEFAULTS.tagline,
      mascotImage: '',
      xHandle: '',
      telegram: '',
      supply: String(MEME_DEFAULTS.supply),
      goalUsd: String(MEME_DEFAULTS.goalUsd),
      softCapUsd: String(MEME_DEFAULTS.softCapUsd),
      durationDays: String(MEME_DEFAULTS.durationDays),
      collateralPct: String(MEME_DEFAULTS.collateralPct),
      templateId: '',
      authority: '',
      platformId: '',
      collateralMint: '',
    },
  })

  useEffect(() => {
    if (registry?.platformId) setValue('platformId', registry.platformId)
    const defMint = (registry as any)?.defaultCollateralMint as string | undefined
    if (defMint) setValue('collateralMint', defMint)
  }, [registry, setValue])

  useEffect(() => {
    if (authority) setValue('authority', authority)
  }, [authority, setValue])

  const memeTemplateId = useMemo(() => {
    const meme = templates.find(t =>
      `${t.templateId} ${t.name}`.toLowerCase().includes('meme')
    )
    return meme?.templateId ?? templates[0]?.templateId ?? ''
  }, [templates])

  useEffect(() => {
    if (memeTemplateId) setValue('templateId', memeTemplateId)
  }, [memeTemplateId, setValue])

  const watched = watch()
  const preview = useMemo(() => {
    const supply = Number(watched.supply) || 0
    const goal = Number(watched.goalUsd) || 0
    const tokenPrice = supply > 0 ? Math.max(1, Math.floor(toMicroUsdt(goal) / supply)) : 0
    const end = new Date(Date.now() + (Number(watched.durationDays) || 0) * 86400000)
    return { tokenPrice, end }
  }, [watched.supply, watched.goalUsd, watched.durationDays])

  const nextFromStep = async (fields: (keyof FormValues)[]) => {
    const ok = await trigger(fields)
    if (ok) setActiveStep(s => s + 1)
  }

  const issueMint = async (projectId: string, decimals: number, supply: number) => {
    setMintError(null)
    setMintStatus(null)
    setIsMinting(true)
    try {
      const {mint} = await createMemeMint({
        projectId,
        authority,
        decimals,
        supply,
        onProgress: setMintStatus,
      })
      setMintAddress(mint)
      toast.success('Token creado en Solana')
    } catch (err: any) {
      const message = err?.message || 'No se pudo crear el token.'
      setMintError(message)
      toast.error(message)
    } finally {
      setIsMinting(false)
      setMintStatus(null)
    }
  }

  const retryMint = () => {
    if (launchedProjectId && launchedSupply) {
      issueMint(launchedProjectId, MEME_DEFAULTS.decimals, launchedSupply)
    }
  }

  const onLaunch = (data: FormValues) => {
    launchMeme(
      {
        name: data.name,
        symbol: data.symbol,
        tagline: data.tagline,
        mascotImage: data.mascotImage,
        xHandle: data.xHandle,
        telegram: data.telegram,
        supply: Number(data.supply),
        decimals: MEME_DEFAULTS.decimals,
        goalUsd: Number(data.goalUsd),
        softCapUsd: Number(data.softCapUsd),
        durationDays: Number(data.durationDays),
        collateralPct: Number(data.collateralPct),
        collateralMint: data.collateralMint || undefined,
        templateId: data.templateId,
        platformId: data.platformId,
        authority: data.authority,
        herdCount: MEME_DEFAULTS.herdCount,
        herdAvgPriceUsd: MEME_DEFAULTS.herdAvgPriceUsd,
      },
      {
        onSuccess: ({project, campaign}) => {
          setLaunchedCampaignId(campaign.campaignId)
          setLaunchedSlug(project.symbol)
          setLaunchedProjectId(project.projectId)
          setLaunchedSupply(Number(data.supply))
          // The project exists; now issue the real SPL token with Phantom.
          void issueMint(project.projectId, MEME_DEFAULTS.decimals, Number(data.supply))
        },
      }
    )
  }

  const isLoading = templatesLoading || registryLoading

  return (
    <Grid container spacing={6}>
      <Grid item xs={12}>
        <NextLink href='/dashboards/memecoins'>
          <Button variant='text' startIcon={<i className='tabler-arrow-left' />} sx={{ mb: 1, ml: -2 }}>
            Volver al listado
          </Button>
        </NextLink>
        <Typography variant='h4' fontWeight='bold'>
          Nueva Memecoin
        </Typography>
        <Typography variant='body1' color='text.secondary' sx={{ mt: 1 }}>
          Define identidad, números y lanza el token. La página pública se genera sola en{' '}
          <code>{memeWebBase}/meme/[SYMBOL]</code>.
        </Typography>
      </Grid>

      <Grid item xs={12}>
        <Card>
          <CardContent>
            <Stepper activeStep={activeStep} alternativeLabel>
              {steps.map(label => (
                <Step key={label}>
                  <StepLabel>{label}</StepLabel>
                </Step>
              ))}
            </Stepper>
          </CardContent>
        </Card>
      </Grid>

      <Grid item xs={12}>
        <Card>
          <CardHeader title='Conexión de Wallet (autoridad)' />
          <CardContent>
            <SolanaWalletConnector showManualAddress={false}
              onConnect={addr => {
                setAuthority(addr)
                setValue('authority', addr)
              }}
              onDisconnect={() => {
                setAuthority('')
                setValue('authority', '')
              }}
            />
            <Alert severity='info' sx={{ mt: 2 }}>
              La wallet conectada será la autoridad on-chain del proyecto y la campaña (firma devnet
              vía backend authority según configuración del servidor).
            </Alert>
          </CardContent>
        </Card>
      </Grid>

      <Grid item xs={12}>
        <Card>
          <CardHeader
            title={
              activeStep === 0
                ? 'Paso 1 — Identidad meme'
                : activeStep === 1
                  ? 'Paso 2 — Números del launch'
                  : 'Paso 3 — Revisar y lanzar'
            }
          />
          <CardContent>
            {isLoading ? (
              <Box display='flex' justifyContent='center' p={4}>
                <CircularProgress />
              </Box>
            ) : (
              <form onSubmit={handleSubmit(onLaunch)}>
                <Grid container spacing={4}>
                  {activeStep === 0 && (
                    <>
                      <Grid item xs={12} md={6}>
                        <Controller
                          name='name'
                          control={control}
                          rules={{ required: 'El nombre es requerido', minLength: { value: 2, message: 'Mínimo 2 caracteres' } }}
                          render={({ field }) => (
                            <TextField {...field} fullWidth label='Nombre del token' placeholder='VacaCoin' error={!!errors.name} helperText={errors.name?.message} />
                          )}
                        />
                      </Grid>
                      <Grid item xs={12} md={6}>
                        <Controller
                          name='symbol'
                          control={control}
                          rules={{
                            required: 'El ticker es requerido',
                            pattern: { value: /^[A-Za-z0-9]{2,12}$/, message: '2-12 letras/números. Se publica en mayúsculas.' },
                          }}
                          render={({ field }) => (
                            <TextField {...field} fullWidth label='Ticker (slug público)' placeholder='VACA' error={!!errors.symbol} helperText={errors.symbol?.message || 'Será la URL: /meme/VACA'} />
                          )}
                        />
                      </Grid>
                      <Grid item xs={12}>
                        <Controller
                          name='tagline'
                          control={control}
                          render={({ field }) => (
                            <TextField {...field} fullWidth multiline minRows={2} label='Tagline' placeholder='La vaquita más degen de Solana' />
                          )}
                        />
                      </Grid>
                      <Grid item xs={12} md={6}>
                        <Controller
                          name='mascotImage'
                          control={control}
                          render={({ field }) => (
                            <TextField {...field} fullWidth label='URL mascota (temporal hasta diseño final)' placeholder='https://.../vaquita.png' helperText='El diseño de la vaquita se define después; este campo es intercambiable.' />
                          )}
                        />
                      </Grid>
                      <Grid item xs={12} md={3}>
                        <Controller
                          name='xHandle'
                          control={control}
                          render={({ field }) => (
                            <TextField {...field} fullWidth label='X (opcional)' placeholder='@vacacoin' />
                          )}
                        />
                      </Grid>
                      <Grid item xs={12} md={3}>
                        <Controller
                          name='telegram'
                          control={control}
                          render={({ field }) => (
                            <TextField {...field} fullWidth label='Telegram (opcional)' placeholder='t.me/vacacoin' />
                          )}
                        />
                      </Grid>
                    </>
                  )}

                  {activeStep === 1 && (
                    <>
                      <Grid item xs={12} md={4}>
                        <Controller
                          name='supply'
                          control={control}
                          rules={{ required: 'Requerido', validate: v => Number(v) > 0 || 'Debe ser mayor a 0' }}
                          render={({ field }) => (
                            <TextField {...field} fullWidth type='number' label='Supply total' error={!!errors.supply} helperText={errors.supply?.message || 'Default: 1.000.000.000'} />
                          )}
                        />
                      </Grid>
                      <Grid item xs={12} md={4}>
                        <Controller
                          name='goalUsd'
                          control={control}
                          rules={{ required: 'Requerido', validate: v => Number(v) > 0 || 'Debe ser mayor a 0' }}
                          render={({ field }) => (
                            <TextField {...field} fullWidth type='number' label='Meta (USD)' error={!!errors.goalUsd} helperText={errors.goalUsd?.message || 'VACA: 60000 (50 vacas × $1200)'} />
                          )}
                        />
                      </Grid>
                      <Grid item xs={12} md={4}>
                        <Controller
                          name='softCapUsd'
                          control={control}
                          rules={{ required: 'Requerido', validate: v => Number(v) > 0 || 'Debe ser mayor a 0' }}
                          render={({ field }) => (
                            <TextField {...field} fullWidth type='number' label='Soft cap (USD)' error={!!errors.softCapUsd} helperText={errors.softCapUsd?.message || 'Default: 30000'} />
                          )}
                        />
                      </Grid>
                      <Grid item xs={12} md={4}>
                        <Controller
                          name='durationDays'
                          control={control}
                          rules={{
                            required: 'La duración es requerida',
                            validate: v => {
                              const n = Number(v)
                              if (!Number.isFinite(n)) return 'Debe ser un número'
                              if (n < 7) return 'Mínimo 7 días'
                              if (n > 365) return 'Máximo 365 días'
                              return true
                            },
                          }}
                          render={({ field }) => (
                            <TextField
                              {...field}
                              fullWidth
                              type='number'
                              label='Duración (días) — editable'
                              error={!!errors.durationDays}
                              helperText={errors.durationDays?.message || 'Precargado: 210 días (~7 meses, ciclo de engorde)'}
                            />
                          )}
                        />
                      </Grid>
                      <Grid item xs={12} md={4}>
                        <Controller
                          name='collateralPct'
                          control={control}
                          rules={{ required: 'Requerido', validate: v => (Number(v) >= 0 && Number(v) <= 100) || 'Entre 0 y 100' }}
                          render={({ field }) => (
                            <TextField {...field} fullWidth type='number' label='Colateral (% de la meta)' error={!!errors.collateralPct} helperText={errors.collateralPct?.message || 'Default: 20%. 0 = sin colateral'} />
                          )}
                        />
                      </Grid>
                      <Grid item xs={12} md={4}>
                        <Controller
                          name='templateId'
                          control={control}
                          rules={{ required: 'Debe seleccionar una plantilla' }}
                          render={({ field }) => (
                            <TextField {...field} select fullWidth label='Plantilla de campaña' error={!!errors.templateId} helperText={errors.templateId?.message}>
                              {templates.length === 0 ? (
                                <MenuItem disabled value=''>
                                  Sin plantillas activas — crea la plantilla meme-1 primero
                                </MenuItem>
                              ) : (
                                templates.map(t => (
                                  <MenuItem key={t.templateId} value={t.templateId}>
                                    {t.name} ({t.templateId})
                                  </MenuItem>
                                ))
                              )}
                            </TextField>
                          )}
                        />
                      </Grid>
                      <Grid item xs={12} md={6}>
                        <Controller
                          name='authority'
                          control={control}
                          rules={{ required: 'La autoridad es requerida' }}
                          render={({ field }) => (
                            <TextField
                              {...field}
                              fullWidth
                              label='Autoridad (wallet)'
                              error={!!errors.authority}
                              helperText={errors.authority?.message || 'Se autocompleta al conectar Phantom'}
                              disabled
                            />
                          )}
                        />
                      </Grid>
                      <Grid item xs={12} md={3}>
                        <Controller
                          name='platformId'
                          control={control}
                          rules={{ required: 'Requerido' }}
                          render={({ field }) => (
                            <TextField {...field} fullWidth label='Platform ID' disabled helperText='Desde Platform Registry' />
                          )}
                        />
                      </Grid>
                      <Grid item xs={12} md={3}>
                        <Controller
                          name='collateralMint'
                          control={control}
                          render={({ field }) => (
                            <TextField {...field} fullWidth label='Collateral mint (USDT)' helperText='Default del registry; vacío = solo DB' />
                          )}
                        />
                      </Grid>
                      <Grid item xs={12}>
                        <Alert severity='success'>
                          Precio implícito: {preview.tokenPrice} micro-USDT por token · Cierre estimado:{' '}
                          {isNaN(preview.end.getTime()) ? '—' : preview.end.toLocaleDateString()} · Manada:{' '}
                          {MEME_DEFAULTS.herdCount} vacas × ${MEME_DEFAULTS.herdAvgPriceUsd}
                        </Alert>
                      </Grid>
                    </>
                  )}

                  {activeStep === 2 && (
                    <Grid item xs={12}>
                      <Alert severity='info' sx={{ mb: 2 }}>
                        Se creará el proyecto SPL <strong>{watched.symbol?.toUpperCase()}</strong> y su
                        campaña de <strong>${watched.goalUsd}</strong> a{' '}
                        <strong>{watched.durationDays} días</strong> con soft cap $
                        {watched.softCapUsd} y{' '}
                        {Number(watched.collateralPct) === 0 ? 'sin colateral' : `colateral ${watched.collateralPct}%`}. Decimals:{' '}
                        {MEME_DEFAULTS.decimals}.
                      </Alert>
                      {launchedSlug ? (
                        <Box mt={2}>
                          <Alert severity='success'>
                            ¡Proyecto y campaña creados! La campaña queda en estado <strong>Borrador (draft)</strong>.
                            <br />
                            {Number(watched.collateralPct) === 0
                              ? 'Debes ir al panel de lanzamiento para activar la campaña (no requiere colateral).'
                              : 'Debes ir al panel de lanzamiento para depositar el colateral y activar la campaña.'}
                          </Alert>
                          <Box mt={2}>
                            {isMinting ? (
                              <Alert severity='info' icon={<CircularProgress size={16} />}>
                                {mintStatus ?? 'Creando el token…'} Firma y aprueba en Phantom.
                              </Alert>
                            ) : mintAddress ? (
                              <Alert severity='success'>
                                Token creado en Solana:{' '}
                                <Typography
                                  component='span'
                                  variant='body2'
                                  sx={{ wordBreak: 'break-all', fontFamily: 'monospace' }}
                                >
                                  {mintAddress}
                                </Typography>
                              </Alert>
                            ) : mintError ? (
                              <Alert severity='error'>
                                La campaña se creó, pero el token no: {mintError}
                                <Box mt={1} display='flex' gap={1} flexWrap='wrap'>
                                  <Button
                                    variant='outlined'
                                    size='small'
                                    onClick={retryMint}
                                    disabled={isMinting}
                                    startIcon={isMinting ? <CircularProgress size={16} color='inherit' /> : null}
                                  >
                                    {isMinting ? 'Reintentando…' : 'Reintentar token'}
                                  </Button>
                                  <Typography variant='body2' color='text.secondary' sx={{ alignSelf: 'center', fontSize: 12 }}>
                                    Asegúrate de firmar en Phantom antes de ~60 s
                                  </Typography>
                                </Box>
                              </Alert>
                            ) : null}
                          </Box>
                          <Box mt={2} display='flex' gap={2} flexWrap='wrap'>
                            <Link
                              href={`/dashboards/solana-campaigns/${launchedCampaignId}`}
                              variant='body2'
                              color='primary'
                              sx={{ textDecoration: 'underline', cursor: 'pointer' }}
                            >
                              Ir a Gestionar Lanzamiento →
                            </Link>
                            <Link
                              href={`${memeWebBase}/meme/${launchedSlug.toUpperCase()}`}
                              target='_blank'
                              rel='noopener'
                              variant='body2'
                              color='primary'
                              sx={{ textDecoration: 'underline', cursor: 'pointer' }}
                            >
                              Ver página pública
                            </Link>
                          </Box>
                        </Box>
                      ) : (
                        <Typography variant='body2' color='text.secondary'>
                          Al lanzar, el backend crea proyecto + campaña on-chain (devnet) y deja la
                          campaña en estado <strong>Borrador</strong>. Luego debes usar el panel
                          "Gestionar lanzamiento" para{' '}
                          {Number(watched.collateralPct) === 0 ? 'activarla (sin colateral).' : 'depositar colateral y activar la campaña.'}
                        </Typography>
                      )}
                    </Grid>
                  )}

                  <Grid item xs={12} display='flex' gap={2} justifyContent='space-between'>
                    <Box display='flex' gap={2}>
                      <Button variant='tonal' onClick={() => router.back()} disabled={isLaunching}>
                        Cancelar
                      </Button>
                      {activeStep > 0 && (
                        <Button
                          variant='outlined'
                          onClick={() => setActiveStep(s => s - 1)}
                          disabled={isLaunching}
                        >
                          Atrás
                        </Button>
                      )}
                    </Box>
                    {activeStep < 2 ? (
                      <Button
                        variant='contained'
                        onClick={() =>
                          nextFromStep(
                            activeStep === 0
                              ? ['name', 'symbol']
                              : ['supply', 'goalUsd', 'softCapUsd', 'durationDays', 'collateralPct', 'templateId', 'authority', 'platformId']
                          )
                        }
                      >
                        Siguiente
                      </Button>
                    ) : (
                      <Button
                        type='submit'
                        variant='contained'
                        disabled={isLaunching || !!launchedSlug}
                        startIcon={isLaunching ? <CircularProgress size={20} color='inherit' /> : <i className='tabler-rocket' />}
                      >
                        {isLaunching ? 'Lanzando...' : 'Lanzar memecoin'}
                      </Button>
                    )}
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

export default MemeWizard
