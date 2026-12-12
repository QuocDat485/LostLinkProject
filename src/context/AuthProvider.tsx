import {
  useState,
  useEffect,
  useCallback,
  useRef,
} from 'react'

import type { ReactNode } from 'react'
import { getCurrentUser } from 'aws-amplify/auth'
import type { AuthUser } from 'aws-amplify/auth'
import { Hub } from 'aws-amplify/utils'

import { AuthContext } from './auth-context'

export default function AuthProvider({
  children,
}: {
  children: ReactNode
}) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const requestId = useRef(0)

  const refreshUser = useCallback(async () => {
    const id = ++requestId.current

    try {
      const currentUser = await getCurrentUser()

      if (id === requestId.current) {
        setUser(currentUser)
      }
    } catch {
      if (id === requestId.current) {
        setUser(null)
      }
    } finally {
      if (id === requestId.current) {
        setIsLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    const cancelListener = Hub.listen(
      'auth',
      ({ payload }) => {
        switch (payload.event) {
          case 'signedIn':
            void refreshUser()
            break

          case 'signedOut':
            requestId.current++
            setUser(null)
            setIsLoading(false)
            break

          case 'tokenRefresh_failure':
            void refreshUser()
            break
        }
      }
    )

    void refreshUser()

    return () => {
      requestId.current++
      cancelListener()
    }
  }, [refreshUser])

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: user !== null,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}