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
    if (status === 409) return new ApiError('Dữ liệu đã thay đổi hoặc bài đăng không còn OPEN. Vui lòng tải lại.', status, 'CONFLICT')
    if (status === 400) return new ApiError('Thông tin gửi lên không hợp lệ. Kiểm tra các trường và thử lại.', status, 'BAD_REQUEST')
    if (status === 413) return new ApiError('Dung lượng ảnh vượt quá giới hạn.', status, 'PAYLOAD_TOO_LARGE')
    if (status === 415) return new ApiError('Định dạng ảnh không được hỗ trợ.', status, 'UNSUPPORTED_MEDIA_TYPE')
    if (status === 500 || status === 503) return new ApiError('Dịch vụ tạm thời không khả dụng. Vui lòng thử lại sau.', status, 'SERVICE_UNAVAILABLE')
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

// Keep diagnostic errors for the service layer; present actionable language in the UI.
const friendlyCodes: Record<string, string> = {
  API_NOT_CONFIGURED: 'Tính năng này tạm thời chưa khả dụng. Vui lòng thử lại sau.',
  INVALID_API_URL: 'Tính năng này tạm thời chưa khả dụng. Vui lòng thử lại sau.',
  INVALID_API_TARGET: 'Không thể mở nội dung này. Vui lòng thử lại.',
  API_NOT_IMPLEMENTED: 'Tính năng này chưa khả dụng.',
  CONFLICT: 'Thông tin đã thay đổi. Vui lòng cập nhật và thử lại.',
  BAD_REQUEST: 'Vui lòng kiểm tra lại thông tin đã nhập.',
  NOT_FOUND: 'Không tìm thấy nội dung này hoặc nội dung không còn tồn tại.',
  NETWORK_ERROR: 'Không thể kết nối. Vui lòng kiểm tra mạng và thử lại.',
  INVALID_UPLOAD_URL: 'Chưa thể tải ảnh lên. Vui lòng thử lại.',
  INVALID_OBJECT_KEY: 'Chưa thể lưu ảnh. Vui lòng thử lại.',
  INVALID_UPLOAD_HEADERS: 'Chưa thể tải ảnh lên. Vui lòng thử lại.',
  CONTENT_TYPE_MISMATCH: 'Ảnh không đúng định dạng yêu cầu. Vui lòng chọn ảnh khác.',
  UPLOAD_FAILED: 'Chưa thể tải ảnh lên. Vui lòng thử lại.',
  UPLOAD_NETWORK_ERROR: 'Chưa thể tải ảnh lên. Vui lòng kiểm tra mạng và thử lại.',
  EMPTY_FILE: 'Ảnh không có nội dung. Vui lòng chọn ảnh khác.',
}

const accountErrors: Record<string, string> = {
  UsernameExistsException: 'Email này đã được đăng ký. Bạn có thể đăng nhập hoặc đặt lại mật khẩu.',
  UserNotFoundException: 'Không tìm thấy tài khoản này. Vui lòng kiểm tra lại email.',
  NotAuthorizedException: 'Tài khoản hoặc thông tin xác minh không hợp lệ. Vui lòng kiểm tra lại.',
  UserNotConfirmedException: 'Tài khoản chưa được xác minh. Vui lòng kiểm tra email.',
  CodeMismatchException: 'Mã xác minh không đúng. Vui lòng kiểm tra lại.',
  ExpiredCodeException: 'Mã xác minh đã hết hạn. Vui lòng yêu cầu mã mới.',
  InvalidPasswordException: 'Mật khẩu chưa đáp ứng yêu cầu bảo mật.',
  LimitExceededException: 'Bạn đã thực hiện quá nhiều lần. Vui lòng thử lại sau.',
  TooManyRequestsException: 'Bạn đã thực hiện quá nhiều lần. Vui lòng thử lại sau.',
}

const friendlyMessages: Record<string, string> = {
  'Phản hồi phân trang Member 2 không hợp lệ.': 'Chưa thể tải danh sách. Vui lòng thử lại.',
  'Chi tiết Member 2 không hợp lệ.': 'Chưa thể xem thông tin bài đăng. Vui lòng thử lại.',
  'Phản hồi tạo bài Member 2 không hợp lệ. Kiểm tra Bài đăng của tôi trước khi gửi lại.': 'Chưa thể xác nhận bài đăng đã được tạo. Vui lòng kiểm tra Bài đăng của tôi trước khi đăng lại.',
  'Phản hồi presigned upload không hợp lệ.': 'Chưa thể lưu ảnh vật phẩm. Vui lòng thử lại.',
  'Vui lòng đăng nhập để sử dụng Member 2.': 'Vui lòng đăng nhập để sử dụng tính năng này.',
  'Thiếu phiên bản dữ liệu hợp lệ. Vui lòng tải lại.': 'Thông tin chưa được cập nhật. Vui lòng tải lại trước khi tiếp tục.',
  'Kết quả AI thiếu mã bài đăng nghiệp vụ hợp lệ.': 'Chưa thể mở bài đăng được đề xuất. Vui lòng thử lại.',
  'Dữ liệu Matching không hợp lệ.': 'Chưa thể tải các vật phẩm được đề xuất. Vui lòng thử lại.',
  'Cấu trúc kết quả Matching không hợp lệ.': 'Chưa thể tải các vật phẩm được đề xuất. Vui lòng thử lại.',
  'Kết quả AI thiếu report_id.': 'Chưa thể xem một số kết quả tìm kiếm. Vui lòng thử lại.',
  'Cấu trúc kết quả AI không hợp lệ.': 'Chưa thể tải kết quả tìm kiếm. Vui lòng thử lại.',
  'Phản hồi tạo yêu cầu không hợp lệ. Kiểm tra Yêu cầu đã gửi trước khi thử lại.': 'Chưa thể xác nhận yêu cầu đã được gửi. Vui lòng kiểm tra Yêu cầu đã gửi trước khi thử lại.',
  'Phản hồi yêu cầu nhận đồ không hợp lệ.': 'Chưa thể xem yêu cầu nhận đồ. Vui lòng thử lại.',
  'Phản hồi bàn giao không hợp lệ.': 'Chưa thể xác minh tiến độ bàn giao. Vui lòng cập nhật lại.',
  'Phản hồi bàn giao không khớp yêu cầu.': 'Chưa thể xác nhận kết quả bàn giao của vật phẩm này. Vui lòng cập nhật tiến độ.',
  'Phản hồi hoạt động nghiệp vụ không hợp lệ.': 'Chưa thể tải thông báo hoặc lịch sử hoạt động. Vui lòng thử lại.',
  'Phản hồi đánh dấu đã đọc không hợp lệ.': 'Chưa thể đánh dấu thông báo đã đọc. Vui lòng thử lại.',
}

export function userErrorMessage(error: unknown, fallback = 'Chưa thể thực hiện thao tác này. Vui lòng thử lại.') {
  if (error instanceof Error && accountErrors[error.name]) return accountErrors[error.name]

  const failure = toApiError(error)
  if (failure.code && friendlyCodes[failure.code]) return friendlyCodes[failure.code]
  if (friendlyMessages[failure.message]) return friendlyMessages[failure.message]

  // Do not expose unknown technical diagnostics or SDK messages to users.
  if (!/[À-ỹ]/u.test(failure.message) || /\b(?:api|backend|frontend|cognito|websocket|dynamodb|lambda|member\s*2|mem2|presigned|upload|version|token|cursor|https?|s3|open|report_id)\b|\b(?:[A-Z]+_)+[A-Z_]+\b/i.test(failure.message)) return fallback
  return failure.message
}
