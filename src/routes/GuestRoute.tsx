import {
  Navigate,
  Outlet,
  useLocation,
} from 'react-router-dom'

import { LoaderCircle } from 'lucide-react'
import { useAuth } from '../context/auth-context'

export default function GuestRoute() {
  const { isAuthenticated, isLoading } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <LoaderCircle
          size={32}
          className="animate-spin text-primary"
        />
      </div>
    )
  }

  if (isAuthenticated) {
    const from = location.state?.from

    const destination =
      typeof from === 'string' &&
      from.startsWith('/') &&
      !from.startsWith('//') &&
      !from.includes('\\')
        ? from
        : '/'

    return <Navigate to={destination} replace />
  }

  return <Outlet />
}