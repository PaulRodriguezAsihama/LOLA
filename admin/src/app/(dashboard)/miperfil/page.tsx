'use client'
// React Imports

import { type ReactElement } from 'react'

// Next Imports
import dynamic from 'next/dynamic'

// Component Imports
import AccountSettings from '@views/pages/configuracion-cuenta'
// import { useUserQuery, useWhoIAmQuery } from '@/peticiones/user'

const AccountTab = dynamic(() => import('@views/pages/configuracion-cuenta/account'))
const SecurityTab = dynamic(() => import('@views/pages/configuracion-cuenta/security'))
// const BillingPlansTab = dynamic(() => import('@views/pages/configuracion-cuenta/billing-plans'))
// const NotificationsTab = dynamic(() => import('@views/pages/configuracion-cuenta/notifications'))
// const ConnectionsTab = dynamic(() => import('@views/pages/configuracion-cuenta/connections'))

// Vars
// const tabContentList = (): { [key: string]: ReactElement } => ({
//   account: <AccountTab />,
//   security: <SecurityTab />,
//   'billing-plans': <BillingPlansTab />,
//   notifications: <NotificationsTab />,
//   connections: <ConnectionsTab />
// })

const MiPerfilPage = () => {
  const tabContentList = (): { [key: string]: ReactElement } => ({
    cuenta: <AccountTab />,
    contraseña: <SecurityTab />
    // 'billing-plans': <BillingPlansTab />,
    // notifications: <NotificationsTab />,
    // connections: <ConnectionsTab />
  })

  return <AccountSettings tabContentList={tabContentList()} />
}

export default MiPerfilPage
