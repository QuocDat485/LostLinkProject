import { ApiError } from './apiError'

export type UploadPurpose =
  | 'REPORT_IMAGE'
  | 'CLAIM_EVIDENCE'
  | 'SEARCH_IMAGE'

export interface PresignedUploadRequest {
  fileName: string
  contentType: string
  fileSize: number
  purpose: UploadPurpose
}

export interface PresignedUploadResponse {
  uploadUrl: string
  objectKey: string
  headers?: Record<string, string>
}

const MAX_IMAGE_SIZE = 5 * 1024 * 1024

const ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
]

// ================= VALIDATE FILE =================

export function validateImage(file: File) {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    throw new ApiError(
      'Chỉ hỗ trợ ảnh JPG, PNG và WebP.',
      undefined,
      'INVALID_FILE_TYPE'
    )
  }

  if (file.size === 0) {
    throw new ApiError(
      'File hình ảnh không có dữ liệu.',
      undefined,
      'EMPTY_FILE'
    )
  }

  if (file.size > MAX_IMAGE_SIZE) {
    throw new ApiError(
      'Dung lượng ảnh không được vượt quá 5 MB.',
      undefined,
      'FILE_TOO_LARGE'
    )
  }
}

// ================= BUILD REQUEST =================

export function createUploadRequest(
  file: File,
  purpose: UploadPurpose
): PresignedUploadRequest {
  validateImage(file)

  return {
    fileName: file.name,
    contentType: file.type,
    fileSize: file.size,
    purpose,
  }
}

// ================= UPLOAD TO S3 =================

export async function uploadToS3(
  file: File,
  presigned: PresignedUploadResponse,
  signal?: AbortSignal
): Promise<string> {
  validateImage(file)

  let target: URL

  try {
    target = new URL(presigned.uploadUrl)
  } catch {
    throw new ApiError(
      'Địa chỉ upload không hợp lệ.',
      undefined,
      'INVALID_UPLOAD_URL'
    )
  }

  if (
    target.protocol !== 'https:' ||
    target.username ||
    target.password
  ) {
    throw new ApiError(
      'Địa chỉ upload phải sử dụng HTTPS.',
      undefined,
      'INVALID_UPLOAD_URL'
    )
  }

  if (!presigned.objectKey.trim()) {
    throw new ApiError(
      'Không tìm thấy mã lưu trữ hình ảnh.',
      undefined,
      'INVALID_OBJECT_KEY'
    )
  }

  const headers = new Headers(
    presigned.headers || {}
  )

  // Không gửi JWT hoặc thông tin phiên đăng nhập lên S3
  if (
    headers.has('Authorization') ||
    headers.has('Cookie')
  ) {
    throw new ApiError(
      'Header upload không hợp lệ.',
      undefined,
      'INVALID_UPLOAD_HEADERS'
    )
  }

  const signedContentType =
    headers.get('Content-Type')

  if (
    signedContentType &&
    signedContentType !== file.type
  ) {
    throw new ApiError(
      'Content-Type không khớp với Presigned URL.',
      undefined,
      'CONTENT_TYPE_MISMATCH'
    )
  }

  if (!signedContentType) {
    headers.set('Content-Type', file.type)
  }

  let response: Response

  try {
    response = await fetch(
      presigned.uploadUrl,
      {
        method: 'PUT',
        headers,
        body: file,
        credentials: 'omit',
        redirect: 'error',
        referrerPolicy: 'no-referrer',
        signal,
      }
    )
  } catch (error) {
    if (signal?.aborted) {
      throw error
    }

    throw new ApiError(
      'Không thể kết nối đến dịch vụ lưu trữ ảnh.',
      undefined,
      'UPLOAD_NETWORK_ERROR'
    )
  }

  if (!response.ok) {
    throw new ApiError(
      'Không thể tải hình ảnh lên S3.',
      response.status,
      'UPLOAD_FAILED'
    )
  }

  return presigned.objectKey
}
