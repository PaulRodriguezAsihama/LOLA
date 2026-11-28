'use client'
// Next Imports
// MUI Imports
import { useTheme } from '@mui/material/styles'
// import { useSelector } from 'react-redux'
// Third-party Imports
import PerfectScrollbar from 'react-perfect-scrollbar'
import { jwtDecode } from 'jwt-decode'

// Type Imports
import type { VerticalMenuContextProps } from '@menu/components/vertical-menu/Menu'

// Component Imports
import { Menu, MenuItem } from '@menu/vertical-menu'
// import CustomChip from '@core/components/mui/Chip'

// import { GenerateVerticalMenu } from '@components/GenerateMenu'

// Hook Imports
import useVerticalNav from '@menu/hooks/useVerticalNav'

// Styled Component Imports
import StyledVerticalNavExpandIcon from '@menu/styles/vertical/StyledVerticalNavExpandIcon'

// Style Imports
import menuItemStyles from '@core/styles/vertical/menuItemStyles'
import menuSectionStyles from '@core/styles/vertical/menuSectionStyles'
import Cookies from 'js-cookie'
import { LoginJWTResponse } from '@/types/types'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

// Menu Data Imports
// import menuData from '@/data/navigation/verticalMenuData'

type RenderExpandIconProps = {
  open?: boolean
  transitionDuration?: VerticalMenuContextProps['transitionDuration']
}

type Props = {
  scrollMenu: (container: any, isPerfectScrollbar: boolean) => void
}

const RenderExpandIcon = ({ open, transitionDuration }: RenderExpandIconProps) => (
  <StyledVerticalNavExpandIcon open={open} transitionDuration={transitionDuration}>
    <i className='tabler-chevron-right' />
  </StyledVerticalNavExpandIcon>
)

function getNormalizedRole(dataDecoded: LoginJWTResponse & { type?: string }) {
  const rawRole = dataDecoded?.role || dataDecoded?.type || ''
  return String(rawRole).trim().toUpperCase()
}

const VerticalMenu = ({ scrollMenu }: Props) => {
  // Hooks
  const theme = useTheme()
  const verticalNavOptions = useVerticalNav()
  const router = useRouter()

  const [dataDecoded, setDataDecoded] = useState<LoginJWTResponse | null>(null)

  useEffect(() => {
    const cookies = Cookies.get('AUTH_CRED')
    if (!cookies) {
      router.push('/login')
      return
    }

    try {
      const token = JSON.parse(cookies)['token']
      const decoded: LoginJWTResponse = jwtDecode(token)
      setDataDecoded(decoded)
    } catch (error) {
      console.error('Error decoding token:', error)
      router.push('/login')
    }
  }, [router])

  // Vars
  const { isBreakpointReached, transitionDuration } = verticalNavOptions
  const normalizedRole = dataDecoded ? getNormalizedRole(dataDecoded) : ''
  const isSuper = normalizedRole === 'SUPER'

  const ScrollWrapper = isBreakpointReached ? 'div' : PerfectScrollbar
  if (!dataDecoded) return null
  return (
    // eslint-disable-next-line lines-around-comment
    /* Custom scrollbar instead of browser scroll, remove if you want browser scroll only */
    <ScrollWrapper
      {...(isBreakpointReached
        ? {
            className: 'bs-full overflow-y-auto overflow-x-hidden',
            onScroll: container => scrollMenu(container, false)
          }
        : {
            options: { wheelPropagation: false, suppressScrollX: true },
            onScrollY: container => scrollMenu(container, true)
          })}
    >
      {/* Incase you also want to scroll NavHeader to scroll with Vertical Menu, remove NavHeader from above and paste it below this comment */}
      {/* Vertical Menu */}
      <Menu
        popoutMenuOffset={{ mainAxis: 23 }}
        menuItemStyles={menuItemStyles(verticalNavOptions, theme)}
        renderExpandIcon={({ open }) => <RenderExpandIcon open={open} transitionDuration={transitionDuration} />}
        renderExpandedMenuItemIcon={{ icon: <i className='tabler-circle text-xs' /> }}
        menuSectionStyles={menuSectionStyles(verticalNavOptions, theme)}
      >
        <MenuItem href={`/dashboards/mis-inversiones`} icon={<i className='tabler-currency-dollar' />}>
          Mis Inversiones
        </MenuItem>
        <MenuItem href={`/dashboards/memecoins`} icon={<i className='tabler-coins' />}>
          Memecoins
        </MenuItem>
        <MenuItem href={`/dashboards/memecoins/create`} icon={<i className='tabler-circle-plus' />}>
          Nueva Memecoin
        </MenuItem>
        <MenuItem href={`/dashboards/solana-campaigns`} icon={<i className='tabler-coins' />}>
          Campañas Solana
        </MenuItem>
        <MenuItem href={`/dashboards/solana-campaigns/create`} icon={<i className='tabler-circle-plus' />}>
          Nueva Campaña Solana
        </MenuItem>
        {(isSuper || normalizedRole === 'ADM') ? (
          <>
            {isSuper && (
              <MenuItem href={`/dashboards/usuarios`} icon={<i className='tabler-user' />}>
                Usuarios
              </MenuItem>
            )}
            <MenuItem href={`/dashboards/proyectos-antiguos`} icon={<i className='tabler-trash-off' />}>
              Proyectos Antiguos
            </MenuItem>
          </>
        ) : null}
      </Menu>
    </ScrollWrapper>
  )
}

export default VerticalMenu
