import { fetchAuthSession } from 'aws-amplify/auth'
import { createApiClient } from './api/apiClient'

const ADMIN_API_URL = 'https://zoog1fs7y7.execute-api.ap-southeast-2.amazonaws.com'

const adminClient = createApiClient(
  ADMIN_API_URL,
  async () => {
    const session = await fetchAuthSession()

    const token = session.tokens?.accessToken

    if (!token) {
      throw new Error('Phiên đăng nhập không hợp lệ.')
    }

    return token.toString()
  }
)

export interface AdminUser {
  username: string
  sub: string
  email: string
  role: 'ADMIN' | 'USER'
  enabled: boolean
  status: string
  created_at?: string
}

export interface AdminUsersResponse {
  users: AdminUser[]
  next_token: string | null
}

// Danh sách người dùng

export async function getAdminUsers(
  nextToken?: string
) {
  const response = await adminClient.get<AdminUsersResponse>(
    '/admin/users',
    {
      params: nextToken
        ? { next_token: nextToken }
        : undefined,
    }
  )

  return response.data
}

// Thêm người dùng

export async function createAdminUser(
  email: string
) {
  const response = await adminClient.post(
    '/admin/users',
    {
      email: email.trim(),
    }
  )

  return response.data
}

// Khóa / mở khóa tài khoản

export async function updateAdminUserStatus(
  username: string,
  enabled: boolean
) {
  const response = await adminClient.patch(
    `/admin/users/${encodeURIComponent(username)}/status`,
    {
      enabled,
    }
  )

  return response.data
}