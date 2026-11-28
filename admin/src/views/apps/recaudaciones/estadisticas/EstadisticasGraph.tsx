'use client'

import { forwardRef, useState } from 'react'

import { jsPDF } from 'jspdf'
import { toPng } from 'html-to-image'
import Card from '@mui/material/Card'
import Grid from '@mui/material/Grid'
import CardContent from '@mui/material/CardContent'

import Button from '@mui/material/Button'
import Divider from '@mui/material/Divider'

import { Campaigns, Companie } from '@/types/types'

import { CardHeader, CircularProgress } from '@mui/material'
import type { TextFieldProps } from '@mui/material/TextField'
import Link from '@/components/Link'
import CustomTextField from '@/@core/components/mui/TextField'
import AppReactDatepicker from '@/libs/styles/AppReactDatepicker'
import { format } from 'date-fns'

import { useCampaignStatsQuery } from '@/peticiones/campaigns'
import Visitas from '@/components/estadisticas/Visitas'
import MontoTotal from '@/components/estadisticas/MontoTotal'
import BarradeCarga from '@/components/estadisticas/BarradeCarga'
type CustomInputProps = TextFieldProps & {
  label: string
  end: Date | number
  start: Date | number
}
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
    campaigns: Campaigns[]
  }
}

const EstadisticasGraficos = ({ initialValues }: IProps) => {
  const id = initialValues?.campaigns?.[0]?.id
  const [loading, setLoading] = useState(false)

  const [startDateRange, setStartDateRange] = useState<Date | null>(null)
  const [endDateRange, setEndDateRange] = useState<Date | null>(null)

  const startDateParam = startDateRange ? startDateRange.toISOString().split('T')[0] : undefined
  const endDateParam = endDateRange ? endDateRange.toISOString().split('T')[0] : undefined

  const finalStart = startDateParam && endDateParam ? startDateParam : undefined
  const finalEnd = startDateParam && endDateParam ? endDateParam : undefined

  const CustomInput = forwardRef((props: CustomInputProps, ref) => {
    const { label, start, end, ...rest } = props

    const startDate = start ? format(start, 'dd/MM/yyyy') : ''
    const endDate = end ? ` - ${format(end, 'dd/MM/yyyy')}` : ''

    const value = `${startDate}${endDate !== null ? endDate : ''}`

    return <CustomTextField fullWidth inputRef={ref} {...rest} label={label} value={value} />
  })
  const {
    stats,
    isLoading
    // error
  } = useCampaignStatsQuery({
    slug: id,
    startDate: finalStart,
    endDate: finalEnd
  })

  const handleDownloadPDF = async () => {
    const content = document.getElementById('content-to-capture')
    if (!content) {
      console.error('No se encontró el contenido a capturar.')
      return
    }

    try {
      setLoading(true)

      const imgData = await toPng(content, {
        backgroundColor: 'var(--mui-palette-background-paper)',
        quality: 1,
        pixelRatio: 3,
        style: {
          transform: 'scale(1.0)',
          transformOrigin: 'top left',
          paddingBottom: '200px'
        }
      })

      const pdf = new jsPDF('l', 'mm', 'a4')
      const pdfWidth = pdf.internal.pageSize.getWidth()
      const pdfHeight = pdf.internal.pageSize.getHeight()

      const margin = 15
      const imgWidth = pdfWidth - margin * 2

      const imgHeight = ((content.offsetHeight + 50) * imgWidth) / content.offsetWidth

      const maxHeight = pdfHeight - margin * 2 - 20
      const scale = Math.min(1, maxHeight / imgHeight)
      const finalImgWidth = imgWidth * scale
      const finalImgHeight = imgHeight * scale

      const xPos = (pdfWidth - finalImgWidth) / 2
      const yPos = (pdfHeight - finalImgHeight) / 2

      pdf.setFontSize(18)
      pdf.setFont('helvetica', 'bold')
      pdf.text('Reporte de Estadísticas', pdfWidth / 2, 20, { align: 'center' })

      pdf.addImage(imgData, 'PNG', xPos, yPos, finalImgWidth, finalImgHeight)
      pdf.save('Reporte-Estadisticas.pdf')
    } catch (error) {
      console.error('Error al generar el PDF:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleOnChangeRange = (dates: [Date | null, Date | null]) => {
    const [start, end] = dates
    if (start) {
      start.setHours(0, 0, 0, 0)
    }

    if (end) {
      end.setHours(0, 0, 0, 0)
    }

    setStartDateRange(start)
    setEndDateRange(end)

    // if (start && end) {
    //   const formattedStartDate = start.toISOString().split('T')[0]
    //   const formattedEndDate = end.toISOString().split('T')[0]
    // }
  }

  return (
    <>
      <CardHeader
        title={
          <div>
            <span
              color='text.secondary'
              className='text-2xl'
            >{`${initialValues?.company?.user?.name ? initialValues?.company?.user?.name : ''}  ${initialValues?.company?.user?.lastName ? initialValues?.company?.user?.lastName : ''} `}</span>
            <span color='primary' className='font-bold text-2xl'>
              / Recaudaciones
            </span>
          </div>
        }
        sx={{ marginBottom: 4, padding: 0 }}
      />
      {isLoading ? (
        <CircularProgress size={20} color='inherit' />
      ) : (
        <Card>
          <CardContent>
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
                <div className='flex flex-col sm:flex-row gap-2 '>
                  <AppReactDatepicker
                    selectsRange
                    monthsShown={2}
                    endDate={endDateRange as Date}
                    selected={startDateRange}
                    startDate={startDateRange as Date}
                    shouldCloseOnSelect={false}
                    isClearable
                    minDate={new Date()}
                    maxDate={new Date(new Date().setFullYear(new Date().getFullYear() + 2))}
                    id='date-range-picker-months'
                    onChange={handleOnChangeRange}
                    customInput={
                      <CustomInput
                        label=''
                        end={endDateRange as Date | number}
                        start={startDateRange as Date | number}
                        sx={{
                          width: { xs: '100%', sm: 'auto' }
                        }}
                      />
                    }
                  />
                  <Button
                    disabled={loading}
                    variant='contained'
                    color='success'
                    startIcon={<i className='tabler-download' />}
                    onClick={handleDownloadPDF}
                    sx={{
                      width: { xs: '100%', sm: 'auto' }
                    }}
                  >
                    {loading ? <CircularProgress color='inherit' /> : 'Descargar Reporte'}
                  </Button>
                </div>

                <Button
                  variant='outlined'
                  data-testid='vista-previa'
                  color='secondary'
                  startIcon={<i className='tabler-eye' />}
                  sx={{
                    backgroundColor: 'var(--mui-palette-success-lightOpacity)',
                    borderColor: 'var(--mui-palette-success-main)',
                    color: 'primary.main',
                    '&:hover': {
                      backgroundColor: 'var(--mui-palette-success-mainOpacity)'
                    },
                    width: { xs: '100%', sm: 'auto' }
                  }}
                >
                  <Link href={`/dashboards/inversores/${id}/edit`}>Ver Inversores</Link>
                </Button>
              </Grid>
            </Grid>
          </CardContent>
          <Divider />
          <Grid
            id='content-to-capture'
            container
            spacing={6}
            justifyContent='center'
            alignItems='center'
            sx={{ marginY: 10 }}
          >
            <Grid container item xs={12} spacing={6} justifyContent='center'>
              <Grid
                item
                xs={12}
                sm={6}
                sx={{
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center'
                }}
              >
                <Visitas values={stats} />
              </Grid>
              <Grid
                item
                xs={12}
                sm={6}
                sx={{
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                  height: '100%'
                }}
              >
                <MontoTotal
                  title='Monto Total Recaudado'
                  stats={stats?.totalAmountRaised}
                  avatarColor='info'
                  avatarIcon='tabler-chart-bar-popular'
                  avatarSkin='light'
                  avatarSize={80}
                />
              </Grid>
            </Grid>

            <Grid
              item
              xs={12}
              sx={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                marginBottom: 20
              }}
            >
              <div style={{ maxWidth: '700px', width: '100%' }}>
                <BarradeCarga values={stats} />
              </div>
            </Grid>
          </Grid>
        </Card>
      )}
    </>
  )
}

export default EstadisticasGraficos
