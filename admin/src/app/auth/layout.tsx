// Type Imports
import type { ChildrenType } from '@core/types'

// Component Imports
import Providers from '@components/Providers'
import '@assets/iconify-icons/generated-icons.css'
import '../globals.css'

// Util Imports
import { getSystemMode } from '@core/utils/serverHelpers'

/**
 * Layout propio para las rutas del callback OAuth.
 *
 * No reutiliza (blank-layout-pages)/layout.tsx porque ese layout redirige a
 * /dashboards cuando ya existe sesión, lo que rompería el aterrizaje del token
 * durante el inicio de sesión.
 */
const Layout = ({ children }: ChildrenType) => {
  const direction = 'ltr'
  const systemMode = getSystemMode()

  return (
    <Providers direction={direction}>
      <div className='flex is-full min-bs-full flex-auto flex-col'>{children}</div>
    </Providers>
  )
}

export default Layout
