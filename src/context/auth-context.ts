import { createContext, useContext } from 'react'
import type { AuthUser } from 'aws-amplify/auth'

type AuthContextType = {
  user: AuthUser | null
  isLoading: boolean
  isAuthenticated: boolean
  refreshUser: () => Promise<void>
}

export const AuthContext =
  createContext<AuthContextType | undefined>(undefined)

export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error(
      'useAuth must be used inside AuthProvider'
    )
  }

  return context
}