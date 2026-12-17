
import { fetchAuthSession } from 'aws-amplify/auth'
import { createApiClient } from './apiClient'

const aiBaseURL =
  import.meta.env.VITE_AI_API_BASE_URL?.trim() || ''

export const aiClient = createApiClient(
  aiBaseURL,
  async () => {
    const session = await fetchAuthSession()
    const token = session.tokens?.accessToken

    if (!token) {
      throw new Error('Bạn cần đăng nhập để sử dụng AI.')
    }

    return token.toString()
  },
  30000
)

export async function checkAIAuth() {
  const session = await fetchAuthSession()
  const token = session.tokens?.accessToken

  return {
    authenticated: Boolean(token),
    issuer: token?.payload.iss,
    clientId: token?.payload.client_id,
    tokenUse: token?.payload.token_use,
    scope: token?.payload.scope,
    subject: token?.payload.sub,
  }
}
