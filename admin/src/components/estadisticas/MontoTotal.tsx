// MUI Imports
import Card from '@mui/material/Card'
import Typography from '@mui/material/Typography'
import CardContent from '@mui/material/CardContent'

// Third-party Imports
import classnames from 'classnames'

// Type Import
import type { CardStatsVerticalProps } from '@/types/pages/widgetTypes'

// Component Import
import CustomAvatar from '@core/components/mui/Avatar'

const MontoTotal = (props: CardStatsVerticalProps) => {
  // Props
  const { stats = '0', title = 'Monto Total', subtitle = '', avatarIcon, avatarColor, avatarSize, avatarSkin } = props

  return (
    <Card
      sx={{
        width: '100%',
        maxWidth: '400px', // Ajusta el ancho máximo
        height: '350px', // Define la altura
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '16px'
      }}
    >
      <CardContent
        sx={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'start',
          gap: '16px'
        }}
      >
        <CustomAvatar variant='rounded' skin={avatarSkin} size={avatarSize} color={avatarColor}>
          <i className={classnames(avatarIcon, 'text-[50px]')} />
        </CustomAvatar>
        <div className='flex flex-col gap-y-4 '>
          <Typography className='text-3xl' variant='h5'>{title}</Typography>
          <Typography className='text-2xl' color='text.disabled'>{subtitle}</Typography>
          <Typography className='text-2xl' color='text.primary'>{stats} USDT</Typography>
        </div>
        {/* <Chip label={chipText} color={chipColor} variant={chipVariant} size='small' /> */}
      </CardContent>
    </Card>
  )
}

export default MontoTotal
