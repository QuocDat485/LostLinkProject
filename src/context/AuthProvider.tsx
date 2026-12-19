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

import { getCurrentRole } from '../services/authRole'
import type { UserRole } from '../services/authRole'

type AuthIdentity = {
  user: AuthUser
  role: UserRole
}

export default function AuthProvider({
  children,
}: {
  children: ReactNode
}) {
  const [identity, setIdentity] =
    useState<AuthIdentity | null>(null)

  const [isLoading, setIsLoading] = useState(true)

  const requestId = useRef(0)

  const refreshUser = useCallback(async (showLoading = true) => {
    const id = ++requestId.current

    if (showLoading) setIsLoading(true)

    try {
      const currentUser = await getCurrentUser()

      const currentRole = await getCurrentRole(
        currentUser.userId
      )

      if (id === requestId.current) {
        setIdentity(
          currentRole
            ? {
                user: currentUser,
                role: currentRole,
              }
            : null
        )
      }
    } catch {
      if (id === requestId.current) {
        setIdentity(null)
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
          case 'tokenRefresh':
            // Keep the application and socket mounted during routine token rotation.
            void refreshUser(false)
            break

          case 'signedOut':
          case 'tokenRefresh_failure':
            requestId.current++
            setIdentity(null)
            setIsLoading(false)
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
        user: identity?.user ?? null,
        role: identity?.role ?? null,
        isAdmin: identity?.role === 'Admin',
        isLoading,
        isAuthenticated: identity !== null,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}