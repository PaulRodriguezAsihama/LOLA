'use client'

import { useEffect, useState } from 'react'

// MUI Imports
import { styled, useTheme } from '@mui/material/styles'
import useMediaQuery from '@mui/material/useMediaQuery'
import Card from '@mui/material/Card'
import Grid from '@mui/material/Grid'
import CardContent from '@mui/material/CardContent'
import Stepper from '@mui/material/Stepper'
import StepLabel from '@mui/material/StepLabel'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import Divider from '@mui/material/Divider'
import MuiStep from '@mui/material/Step'
import type { StepProps } from '@mui/material/Step'

import { toast } from 'react-toastify'

import CustomAvatar from '@core/components/mui/Avatar'
import DirectionalIcon from '@components/DirectionalIcon'

import StepperWrapper from '@core/styles/stepper'

import { Companie, LoginJWTResponse } from '@/types/types'
import { Step1 } from './Step1'
import { Step2 } from './Step2'
import { Step3 } from './Step3'
import { Step4 } from './Step4'
import { useRouter } from 'next/navigation'
import Cookies from 'js-cookie'
import { jwtDecode } from 'jwt-decode'
import { useUpdateProjectPublishMutation } from '@/peticiones/projects'
import { CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle } from '@mui/material'
type IProps = {
  initialValues?: {
    createdAt: string
    updatedAt: string
    id: string
    headerTitle: string | null
    headerSubtitle: string | null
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
  }
}
// type FormDataType = {
//   nothing: string
// }

// const colorPalettes = ['#FF5733', '#33FF57', '#3357FF', '#FFC300']
// const fonts = ['Arial', 'Roboto', 'Times New Roman', 'Courier New']

// const handleColorSelect = (color: string) => {
//   console.log('Color seleccionado:', color)
// }

// const handleFontSelect = (font: string) => {
//   console.log('Fuente seleccionada:', font)
// }
// Vars
const steps = [
  {
    icon: '1',
    title: 'Diseño de página de la empresa',
    subtitle: 'Páginas Complementarias del Proyecto',
    content: 'Ingrese los detalles de la sección About Us de la landing',
    sub: 'Acerca de Nosotros'
  },
  {
    icon: '2',
    title: 'Diseño de página del proyecto',
    subtitle: 'Registro de Proyecto',
    content: 'Ingrese los detalles del proyecto para su landing',
    sub: 'Cabecera'
  },
  {
    icon: '3',
    title: 'Configuración de Moneda',
    subtitle: 'Configuración de Moneda',
    content: 'En esta sección se configurarán todas las características del token y ICO'
  },
  {
    icon: '4',
    title: 'Duración y Lanzamiento',
    subtitle: 'Duración y Lanzamiento',
    content: 'En esta sección se configurarán aspectos avanzados para el contrato inteligente'
  }
]

const Step = styled(MuiStep)<StepProps>(({ theme }) => ({
  paddingInline: theme.spacing(7),
  '&:first-of-type': {
    paddingLeft: 0
  },
  '&:last-of-type': {
    paddingRight: 0
  },
  '& .MuiStepLabel-iconContainer': {
    display: 'none'
  },
  '&.Mui-completed .step-title , &.Mui-completed .step-subtitle': {
    color: 'var(--mui-palette-text-disabled)'
  },

  [theme.breakpoints.down('md')]: {
    padding: 0,
    ':not(:last-of-type)': {
      marginBlockEnd: theme.spacing(6)
    }
  }
}))

const StepperProject = ({ initialValues }: IProps) => {
  // States
  const [activeStep, setActiveStep] = useState(0)
  const router = useRouter()
  const [dataDecoded, setDataDecoded] = useState<LoginJWTResponse | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [dialogContent, setDialogContent] = useState({
    title: '',
    message: '',
    isError: false
  })

  const { mutate: updateProjectPublish, isLoading: updating } = useUpdateProjectPublishMutation()

  const theme = useTheme()
  const isSmallScreen = useMediaQuery(theme.breakpoints.down('md'))

  const handleCloseDialog = () => setDialogOpen(false)

  useEffect(() => {
    const cookies = Cookies.get('AUTH_CRED')

    if (cookies) {
      try {
        const token = JSON.parse(cookies)['token']
        const decoded: LoginJWTResponse = jwtDecode(token)
        setDataDecoded(decoded)
      } catch (error) {
        console.error('Error al decodificar', error)
      }
    }
  }, [router])

  const handleNext = () => {
    setActiveStep(prevActiveStep => prevActiveStep + 1)

    if (activeStep === steps.length - 1) {
      toast.success('Form Submitted')
    }
  }

  const handleFinalStep = () => {
    if (!initialValues?.id) return
    if (dataDecoded?.role == 'ADM' || dataDecoded?.role == 'SUPER') {
      updateProjectPublish(
        { id: initialValues.id },
        {
          onSuccess: () => {
            setDialogContent({
              title: 'Operación Exitosa',
              message:
                dataDecoded?.role === 'ADM'
                  ? 'Solicitud de publicación enviada correctamente.'
                  : 'Se publicó correctamente.',
              isError: false
            })
            setDialogOpen(true)
          },
          onError: (error: any) => {
            if (error?.status === 409) {
              setDialogContent({
                title: 'Error en la Operación',
                message: 'El proyecto ya fue publicado, no se puede modificar ni eliminar.',
                isError: true
              })
            } else if (error?.status === 500) {
              setDialogContent({
                title: 'Error en la Operación',
                message: 'No fue posible publicar el proyecto',
                isError: true
              })
            } else {
              // Manejo genérico para otros errores
              const errorMessages = Array.isArray(error.response?.data)
                ? error.response.data.map((err: any) => err.message)
                : ['Error desconocido.']
              setDialogContent({
                title: 'Error en la Operación',
                message: errorMessages,
                isError: true
              })
            }
            setDialogOpen(true)
          }
        }
      )
    }
  }

  const handleBack = () => {
    setActiveStep(prevActiveStep => prevActiveStep - 1)
  }

  const renderStepContent = (activeStep: number) => {
    switch (activeStep) {
      case 0:
        return <Step1 initialValues={initialValues} />
      case 1:
        return <Step2 initialValues={initialValues} />
      case 2:
        return <Step3 initialValues={initialValues} />
      case 3:
        return <Step4 initialValues={initialValues} />

      default:
        return 'Unknown step'
    }
  }

  return (
    <>
      <Card>
        <CardContent>
          <StepperWrapper>
            <Stepper
              activeStep={activeStep}
              connector={
                !isSmallScreen ? (
                  <DirectionalIcon
                    ltrIconClass='tabler-chevron-right'
                    rtlIconClass='tabler-chevron-left'
                    className='text-xl'
                  />
                ) : null
              }
            >
              {steps.map((step, index) => {
                return (
                  <Step key={index}>
                    <StepLabel>
                      <div className='step-label'>
                        <CustomAvatar
                          variant='rounded'
                          skin={activeStep === index ? 'filled' : 'light'}
                          {...(activeStep >= index && { color: 'primary' })}
                          {...(activeStep === index && { className: 'shadow-primarySm' })}
                          size={38}
                        >
                          {step.icon}
                        </CustomAvatar>
                        <div>
                          <Typography className='step-title'>{step.title}</Typography>
                          {/* <Typography className='step-subtitle'>{step.subtitle}</Typography> */}
                        </div>
                      </div>
                    </StepLabel>
                  </Step>
                )
              })}
            </Stepper>
          </StepperWrapper>
        </CardContent>
        <Divider sx={{ m: '0 !important' }} />
        <CardContent>
          <>
            <form onSubmit={e => e.preventDefault()}>
              <Grid container spacing={6}>
                <Grid
                  item
                  xs={12}
                  sx={{
                    display: 'flex',
                    flexDirection: { xs: 'column', sm: 'row' },
                    justifyContent: { sm: 'space-between' },
                    alignItems: { xs: 'flex-start', sm: 'center' },
                    gap: 2
                  }}
                >
                  <div>
                    <Typography className='font-medium' color='primary'>
                      {steps[activeStep].subtitle}
                    </Typography>
                    <Typography variant='body2'>{steps[activeStep].content}</Typography>
                    <Typography sx={{ marginTop: 4 }} variant='h6' color='primary'>
                      {steps[activeStep].sub}
                    </Typography>
                  </div>

                </Grid>
                {renderStepContent(activeStep)}
                <Grid item xs={12} className='flex justify-between'>
                  <Button
                    variant='tonal'
                    data-testid='anterior-boton'
                    disabled={activeStep === 0 || updating}
                    onClick={handleBack}
                    startIcon={<DirectionalIcon ltrIconClass='tabler-arrow-left' rtlIconClass='tabler-arrow-right' />}
                    color='secondary'
                  >
                    Anterior
                  </Button>
                  {activeStep === steps.length - 1 ? (
                   ( initialValues?.state === 'draft' || initialValues?.state==='inPostRequest')  ? (
                      <Button
                        variant='contained'
                        data-testid='guardar-boton'
                        disabled={updating}
                        onClick={handleFinalStep}
                        endIcon={<i className='tabler-check' />}
                      >
                        {updating ? (
                          <CircularProgress color='inherit' />
                        ) : dataDecoded?.role === 'ADM' ? (
                          'Solicitar publicación'
                        ) : (
                          'Publicar'
                        )}
                      </Button>
                    ) : null
                  ) : (
                    <Button
                      variant='contained'
                      data-testid='siguiente-boton'
                      onClick={handleNext}
                      endIcon={<DirectionalIcon ltrIconClass='tabler-arrow-right' rtlIconClass='tabler-arrow-left' />}
                    >
                      Siguiente
                    </Button>
                  )}
                </Grid>
              </Grid>
            </form>
          </>
        </CardContent>
      </Card>
      <Dialog open={dialogOpen} onClose={handleCloseDialog}>
        <DialogTitle style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          {dialogContent.isError ? (
            <i className='tabler-face-id-error' style={{ color: 'var(--mui-palette-error-main)', fontSize: '8rem', marginBottom: '0.5rem' }} />
          ) : (
            <i className='tabler-face-id' style={{ color: 'var(--mui-palette-success-main)', fontSize: '8rem', marginBottom: '0.5rem' }} />
          )}

          <Typography style={{ fontSize: '2rem', fontWeight: 'bold' }}>{dialogContent.title}</Typography>
        </DialogTitle>
        <DialogContent>
          {dialogContent.isError && Array.isArray(dialogContent.message) ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {dialogContent.message.map((msg: string, index: number) => (
                <Typography key={index} style={{ whiteSpace: 'pre-wrap' }}>
                  • {msg}
                </Typography>
              ))}
            </div>
          ) : (
            <Typography style={{ fontSize: '2rem' }}>{dialogContent.message}</Typography>
          )}
        </DialogContent>
        <DialogActions>
          {dialogContent.isError ? (
            <Button onClick={handleCloseDialog} variant='contained' color='secondary' data-testid='volver-pasos'>
              Volver
            </Button>
          ) : (
            <Button
              data-testid='ir-dashboards'
              onClick={() => {
                setDialogOpen(false)
                router.push('/dashboards')
              }}
              variant='contained'
              color='primary'
            >
              Ir al Inicio
            </Button>
          )}
        </DialogActions>
      </Dialog>
    </>
  )
}

export default StepperProject
