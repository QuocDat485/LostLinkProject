import { fetchAuthSession } from 'aws-amplify/auth'

export type UserRole = 'Admin' | 'User'

export async function getCurrentRole(
  expectedUserId?: string,
): Promise<UserRole | null> {
  const session = await fetchAuthSession()

  const token = session.tokens?.accessToken

  if (!token) {
    return null
  }

  const payload = token.payload

  if (payload.token_use !== 'access') {
    return null
  }

  if (typeof payload.sub !== 'string') {
    return null
  }

  if (
    expectedUserId &&
    payload.sub !== expectedUserId
  ) {
    return null
  }

  const groups = payload['cognito:groups']

  if (Array.isArray(groups) && groups.includes('Admin')) {
    return 'Admin'
  }

  return 'User'
}