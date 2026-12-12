import axios from 'axios'

export class ApiError extends Error {
  readonly status?: number
  readonly code?: string

  constructor(message: string, status?: number, code?: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error
  if (axios.isAxiosError(error)) {
    const status = error.response?.status
    if (status === 401) return new ApiError('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.', status, 'UNAUTHORIZED')
    if (status === 403) return new ApiError('Bạn không có quyền thực hiện thao tác này.', status, 'FORBIDDEN')
    if (status === 404) return new ApiError('Không tìm thấy dữ liệu yêu cầu.', status, 'NOT_FOUND')
    if (status === 429) return new ApiError('Có quá nhiều yêu cầu. Vui lòng thử lại sau.', status, 'RATE_LIMITED')
    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
      return new ApiError('Yêu cầu quá thời gian chờ. Vui lòng thử lại.', status, 'TIMEOUT')
    }
    return new ApiError(
      status ? 'Không thể xử lý yêu cầu. Vui lòng thử lại.' : 'Không thể kết nối đến máy chủ.',
      status,
      status ? 'HTTP_ERROR' : 'NETWORK_ERROR',
    )
  }
  return new ApiError(error instanceof Error ? error.message : 'Đã có lỗi xảy ra. Vui lòng thử lại.')
}
