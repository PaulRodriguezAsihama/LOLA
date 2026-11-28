// Type Imports
import type { ChildrenType } from '@core/types'

// Component Imports
import Providers from '@components/Providers'
import BlankLayout from '@layouts/BlankLayout'
import '@assets/iconify-icons/generated-icons.css'
import '../globals.css'

// Util Imports
import { getSystemMode } from '@core/utils/serverHelpers'
import { getSession } from '@/utils/getSession'
import { redirect } from 'next/navigation'

type Props = ChildrenType & {

}

const Layout = async ({ children }: Props) => {
  // Vars
  const direction = 'ltr'
  const systemMode = getSystemMode()
  const session = await getSession()

  if (session) {
    redirect('/dashboards')
  }

  return (
    <Providers direction={direction}>
      <BlankLayout systemMode={systemMode}>{children}</BlankLayout>
    </Providers>
  )
}

export default Layout
