import { createContext, useContext } from 'react'
import type { AuthUser } from 'aws-amplify/auth'
import type { UserRole } from '../services/authRole'

type AuthContextType = {
  user: AuthUser | null
  role: UserRole | null
  isAdmin: boolean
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