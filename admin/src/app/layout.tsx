// Next Imports

// Third-party Imports
import 'react-perfect-scrollbar/dist/css/styles.css'

// Type Imports
import type { ChildrenType } from '@core/types'

// Component Imports

// HOC Imports

// Config Imports

// Style Imports
import './globals.css'

// Generated Icon CSS Imports
import '@assets/iconify-icons/generated-icons.css'

export const metadata = {
  title: 'CattleToken ADMIN',
  description:
    'ADMIN'
}

const RootLayout = ({ children }: ChildrenType ) => {
  // Vars

  const direction = 'ltr'

  return (
 
      <html id='__next'  dir={direction}>
        <body className='flex is-full min-bs-full flex-auto flex-col'>{children}</body>
      </html>

  )
}

export default RootLayout
