'use client'

// React Imports
import { useState, type ReactNode } from 'react'

// Third-party Imports
import { Provider } from 'react-redux'

import { store } from '@/redux-store'
import { QueryClient, QueryClientProvider } from 'react-query'
import { useInactivityTimeout } from '@/hooks/useInactivity'
import { AuthWatcher } from '@/configs/AuthWatcher'

const ReduxProvider = ({ children }: { children: ReactNode }) => {
  const [queryClient] = useState(() => new QueryClient())
  useInactivityTimeout()
  return (
    <QueryClientProvider client={queryClient}>
      <Provider store={store}>
        <AuthWatcher />
        {children}
      </Provider>
    </QueryClientProvider>
  )
}

export default ReduxProvider
