'use client'

// Next Imports
import dynamic from 'next/dynamic'

// MUI Imports
import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import CardContent from '@mui/material/CardContent'
import Typography from '@mui/material/Typography'
import { useTheme } from '@mui/material/styles'

// Third Party Imports
import type { ApexOptions } from 'apexcharts'

// Styled Component Imports
const AppReactApexCharts = dynamic(() => import('@/libs/styles/AppReactApexCharts'))

type VisitsDataType = {
  timestamp: string
  visits: number
}

type values = {
  visitsByDay: VisitsDataType[]
  totalVisits: number
}

interface VisitasProps {
  values: values
}

// type DataType = {
//   title: string
//   amount: string
//   trendDiff: number
//   trend?: 'positive' | 'negative'
// }

// // Vars
// const series = [
//   { data: [2000, 2000, 4000, 4000, 3050, 3050, 2050, 2050, 3050, 3050, 4700, 4700, 2750, 2750, 5700, 5700] }
// ]

// const data: DataType[] = [
//   {
//     title: 'Donates',
//     trend: 'negative',
//     amount: '$756.26',
//     trendDiff: 139.34
//   },
//   {
//     title: 'Podcasts',
//     trendDiff: 576.24,
//     amount: '$2,207.03'
//   }
// ]

const Visitas = ({ values }: VisitasProps) => {
  // Hooks

  const data = values?.visitsByDay || []
  const theme = useTheme()

  const sortedData = [...data].sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
  const chartData = sortedData.map(item => [new Date(item.timestamp).getTime(), item.visits])

  const series = [
    {
      name: 'Visitas',
      data: chartData
    }
  ]
  if (!data || data.length === 0) {
    return (
      <Card>
        <CardHeader title='Impresión' subheader='Esta semana' />
        <CardContent>
          <Typography>No hay datos disponibles para mostrar.</Typography>
        </CardContent>
      </Card>
    )
  }

  // Vars
  const warningColor = theme.palette.warning.main

  const options: ApexOptions = {
    chart: {
      parentHeightOffset: 0,
      toolbar: { show: false },
      zoom: {
        enabled: false
      }
    },
    markers: {
      size: 3,
      hover: {
        size: 5
      }
    },
    tooltip: {
      enabled: true,
      followCursor: true,
      x: {
        show: true,
        format: 'dd MMM yyyy'
      },
      y: {
        formatter: val => `${val} visitas`
      },
      shared: false,
      intersect: true
    },
    dataLabels: { enabled: false },
    stroke: {
      width: 2,
      curve: 'straight'
    },
    fill: {
      type: 'gradient',
      gradient: {
        opacityTo: 0,
        opacityFrom: 1,
        shadeIntensity: 1,
        stops: [0, 100],
        colorStops: [
          [
            {
              offset: 0,
              opacity: 0.4,
              color: warningColor
            },
            {
              offset: 100,
              opacity: 0.1,
              color: 'var(--mui-palette-background-paper)'
            }
          ]
        ]
      }
    },
    theme: {
      monochrome: {
        enabled: true,
        shadeTo: 'light',
        shadeIntensity: 1,
        color: warningColor
      }
    },
    grid: {
      show: false,
      padding: {
        top: -40,
        left: 0,
        right: 0,
        bottom: 32
      }
    },
    xaxis: {
      type: 'datetime',
      labels: {
        format: 'dd MMM yyyy',
        datetimeUTC: false,
        rotate: -45
      },
      axisTicks: { show: true },
      axisBorder: { show: true }
    },

    yaxis: {
      min: 0,
      labels: {
        offsetX: -15
      }
    }
  }

  return (
    <Card sx={{ width: '100%', maxWidth: '400px', height: '350px', padding:'10px' }}>
      <CardHeader title='Impresión' subheader='Esta semana' sx={{ padding: '8px 16px' }} />
      <CardContent
        sx={{ padding: '8px 16px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}
      >
        <AppReactApexCharts type='area' height={200} width='100%' series={series} options={options} />
        <Typography className='text-2xl' color='text.primary'>
          {`Visitas totales: ${values?.totalVisits}`}
        </Typography>
      </CardContent>
    </Card>
  )
}

export default Visitas
