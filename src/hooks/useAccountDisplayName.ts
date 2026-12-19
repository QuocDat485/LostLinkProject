import { useQuery } from '@tanstack/react-query'
import { fetchAuthSession, fetchUserAttributes } from 'aws-amplify/auth'
import { useAuth } from '../context/auth-context'

function firstNonEmpty(...values: unknown[]) {
  return values.find((value): value is string => typeof value === 'string' && value.trim().length > 0)?.trim()
}

export function useAccountDisplayName() {
  const { user, isAuthenticated } = useAuth()
  const userId = user?.userId
  const fallback = firstNonEmpty(user?.signInDetails?.loginId, user?.username !== userId ? user?.username : undefined) || 'Tài khoản'

  const profile = useQuery({
    queryKey: ['lostlink', 'account-name', userId],
    enabled: isAuthenticated && !!userId,
    staleTime: 5 * 60_000,
    queryFn: async ({ signal }) => {
      // The existing account's ID token often includes the registration name.
      const session = await fetchAuthSession()
      signal.throwIfAborted()
      const claims = session.tokens?.idToken?.payload
      if ((claims?.sub ?? session.tokens?.accessToken?.payload.sub) !== userId) return ''

      const name = firstNonEmpty(claims?.name, claims?.preferred_username)
      if (name) return name

      // Older or administrator-created accounts may only have an email.
      try {
        const attributes = await fetchUserAttributes()
        signal.throwIfAborted()
        if (attributes.sub && attributes.sub !== userId) return ''
        return firstNonEmpty(attributes.name, attributes.preferred_username, attributes.email, claims?.email) || fallback
      } catch {
        signal.throwIfAborted()
        return firstNonEmpty(claims?.email) || fallback
      }
    },
  })

  return isAuthenticated ? profile.data || fallback : ''
}
