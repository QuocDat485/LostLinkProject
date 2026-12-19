import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useAuth } from './auth-context'
import { clearSearchImage } from '../services/aiSearchImage'

function AccountQueryProvider({ children }: { children: ReactNode }) {
  const [client] = useState(() => new QueryClient({
    defaultOptions: {
      queries: { retry: false, refetchOnWindowFocus: false },
      mutations: { retry: false },
    },
  }))
  useEffect(() => () => clearSearchImage(), [])
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}

export default function ApiQueryProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  // A fresh client and component tree prevent cached data/drafts crossing accounts.
  return <AccountQueryProvider key={user?.userId || 'guest'}>{children}</AccountQueryProvider>
}
