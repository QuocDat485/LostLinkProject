import axios from 'axios'
import { fetchAuthSession } from 'aws-amplify/auth'
import { env } from '../../config/env'
import { ApiError, toApiError } from './apiError'

// Relative URLs only: the JWT must only be sent to the configured API.
export function createApiClient(
  baseURL: string,
  getToken: () => Promise<string | undefined>,
  timeout = env.apiTimeout,
) {
  const client = axios.create({ baseURL, timeout, withCredentials: false })
  client.interceptors.request.use(async config => {
    let base: URL
    try {
      base = new URL(baseURL)
    } catch {
      throw new ApiError('Chưa cấu hình HTTP API hợp lệ.', undefined, 'API_NOT_CONFIGURED')
    }
    if (
      !['https:', 'http:'].includes(base.protocol) || base.username || base.password ||
      (base.protocol === 'http:' && !['localhost', '127.0.0.1', '[::1]'].includes(base.hostname))
    ) {
      throw new ApiError('HTTP API phải sử dụng HTTPS.', undefined, 'INVALID_API_URL')
    }
    const requestURL = config.url || ''
    if (config.baseURL !== baseURL || /^(?:[a-z][a-z\d+.-]*:|[\\/]{2})/i.test(requestURL) || requestURL.includes('\\')) {
      throw new ApiError('Địa chỉ API không được phép.', undefined, 'INVALID_API_TARGET')
    }
    let token: string | undefined
    try {
      token = await getToken()
    } catch {
      throw new ApiError('Không thể xác thực phiên đăng nhập.', 401, 'UNAUTHORIZED')
    }
    if (token) config.headers.set('Authorization', `Bearer ${token}`)
    else config.headers.delete('Authorization')
    return config
  })
  client.interceptors.response.use(response => response, (error: unknown) => {
    // Preserve cancellation for React Query and AbortController callers.
    return Promise.reject(axios.isCancel(error) ? error : toApiError(error))
  })
  return client
}

export const apiClient = createApiClient(env.apiBaseUrl, async () => {
  const session = await fetchAuthSession()
  return session.tokens?.accessToken.toString()
})
