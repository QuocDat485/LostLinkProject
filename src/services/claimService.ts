
import { getReportById, markReportCompleted } from './reportService'
import { pushNotification } from './demoNotificationService'

import type {
  Claim,
  CreateClaimInput,
  HandoverStatus,
} from '../types/claim'

let claims: Claim[] = []

type ReviewDecision = 'APPROVED' | 'REJECTED'

function ensureMockMode() {
  if (import.meta.env.VITE_USE_MOCK !== 'true') {
    throw new Error('API Claim chưa được tích hợp.')
  }
}

// ================= CREATE CLAIM =================

export function createClaim(
  input: CreateClaimInput
): Claim {
  ensureMockMode()

  const report = getReportById(input.reportId)

  if (!report) {
    throw new Error('Bài đăng không tồn tại.')
  }

  if (report.status === 'COMPLETED') {
    throw new Error('Vật phẩm này đã được bàn giao thành công.')
  }

  if (report.type !== 'FOUND') {
    throw new Error(
      'Chỉ có thể gửi yêu cầu nhận đồ đối với bài FOUND.'
    )
  }

  if (!input.claimantId) {
    throw new Error('Bạn cần đăng nhập.')
  }

  if (report.ownerId === input.claimantId) {
    throw new Error(
      'Bạn không thể gửi yêu cầu cho bài đăng của mình.'
    )
  }

  if (hasApprovedClaim(report.id)) {
    throw new Error(
      'Vật phẩm đã có yêu cầu nhận đồ được chấp thuận.'
    )
  }

  if (
    !input.itemFeatures.trim() ||
    !input.uniqueFeatures.trim() ||
    !input.lastSeenLocation.trim() ||
    !input.acceptedDeclaration
  ) {
    throw new Error(
      'Thông tin xác minh chưa đầy đủ.'
    )
  }

  if (input.evidence) {
    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/webp',
    ]

    if (!allowedTypes.includes(input.evidence.type)) {
      throw new Error(
        'Định dạng bằng chứng không hợp lệ.'
      )
    }

    if (input.evidence.size > 5 * 1024 * 1024) {
      throw new Error(
        'Bằng chứng không được vượt quá 5 MB.'
      )
    }
  }

  if (
    hasActiveClaim(
      input.reportId,
      input.claimantId
    )
  ) {
    throw new Error(
      'Bạn đã gửi yêu cầu nhận vật phẩm này.'
    )
  }

  const now = new Date().toISOString()

  const newClaim: Claim = {
    ...input,
    id: crypto.randomUUID(),
    ownerId: report.ownerId,
    status: 'PENDING',
    createdAt: now,
    updatedAt: now,
  }

  claims = [newClaim, ...claims]

  pushNotification({
    recipientId: report.ownerId,
    type: 'CLAIM_RECEIVED',
    title: 'Yêu cầu nhận đồ mới',
    message:
      `Có người gửi yêu cầu nhận lại ` +
      `vật phẩm "${report.title}".`,
    link: '/claims',
  })

  return newClaim
}

// ================= GET CLAIMS =================

// Các yêu cầu do người dùng gửi
export function getMyClaims(
  claimantId: string
): Claim[] {
  if (!claimantId) return []

  return claims.filter(
    (claim) => claim.claimantId === claimantId
  )
}

// Các yêu cầu gửi đến người nhặt
export function getReceivedClaims(
  ownerId: string
): Claim[] {
  if (!ownerId) return []

  return claims.filter(
    (claim) => claim.ownerId === ownerId
  )
}

// Kiểm tra yêu cầu đang hoạt động
export function hasActiveClaim(
  reportId: string,
  claimantId: string
): boolean {
  return claims.some(
    (claim) =>
      claim.reportId === reportId &&
      claim.claimantId === claimantId &&
      claim.status !== 'REJECTED'
  )
}

// Kiểm tra vật phẩm đã có Claim được duyệt
export function hasApprovedClaim(
  reportId: string
): boolean {
  return claims.some(
    (claim) =>
      claim.reportId === reportId &&
      claim.status === 'APPROVED'
  )
}

// ================= REVIEW CLAIM =================

export function reviewClaim(
  claimId: string,
  ownerId: string,
  decision: ReviewDecision,
  rejectionReason?: string
): Claim {
  ensureMockMode()

  const claim = claims.find(
    (item) => item.id === claimId
  )

  if (!claim) {
    throw new Error('Yêu cầu không tồn tại.')
  }

  const report = getReportById(claim.reportId)

  // Kiểm tra quyền xét duyệt
  if (
    !report ||
    !ownerId ||
    claim.ownerId !== ownerId ||
    report.ownerId !== ownerId
  ) {
    throw new Error(
      'Bạn không có quyền xét duyệt yêu cầu này.'
    )
  }

  if (claim.status !== 'PENDING') {
    throw new Error(
      'Yêu cầu này đã được xử lý.'
    )
  }

  if (
    decision === 'APPROVED' &&
    hasApprovedClaim(claim.reportId)
  ) {
    throw new Error(
      'Vật phẩm đã có yêu cầu được chấp thuận.'
    )
  }

  if (
    decision === 'REJECTED' &&
    !rejectionReason?.trim()
  ) {
    throw new Error(
      'Vui lòng nhập lý do từ chối.'
    )
  }

  const now = new Date().toISOString()

  const updatedClaim: Claim = {
    ...claim,
    status: decision,
    updatedAt: now,
    rejectionReason:
      decision === 'REJECTED'
        ? rejectionReason?.trim()
        : undefined,
  }

  const otherPendingClaims =
    decision === 'APPROVED'
      ? claims.filter(
          (item) =>
            item.id !== claimId &&
            item.reportId === claim.reportId &&
            item.status === 'PENDING'
        )
      : []

  claims = claims.map((item) => {

    if (item.id === claimId) {
      return updatedClaim
    }

    // Khi chấp thuận một Claim,
    // tự động từ chối các Claim còn lại
    if (
      decision === 'APPROVED' &&
      item.reportId === claim.reportId &&
      item.status === 'PENDING'
    ) {
      return {
        ...item,
        status: 'REJECTED',
        updatedAt: now,
        rejectionReason:
          'Vật phẩm đã được chấp thuận cho một yêu cầu khác.',
      }
    }

    return item
  })

  pushNotification({
    recipientId: claim.claimantId,

    type:
      decision === 'APPROVED'
        ? 'CLAIM_APPROVED'
        : 'CLAIM_REJECTED',

    title:
      decision === 'APPROVED'
        ? 'Yêu cầu đã được chấp thuận'
        : 'Yêu cầu đã bị từ chối',

    message:
      decision === 'APPROVED'
        ? `Yêu cầu nhận "${report.title}" đã được duyệt.`
        : `Yêu cầu nhận "${report.title}" đã bị từ chối. Hãy xem lý do tại trang yêu cầu đã gửi.`,

    link: '/claims',
  })

  // Thông báo cho các Claim tự động bị từ chối
  otherPendingClaims.forEach((item) => {
    pushNotification({
      recipientId: item.claimantId,
      type: 'CLAIM_REJECTED',
      title: 'Yêu cầu đã bị từ chối',
      message:
        `Vật phẩm "${report.title}" đã được ` +
        `chấp thuận cho một yêu cầu khác.`,
      link: '/claims',
    })
  })

  return updatedClaim
}


// ================= GET CLAIM DETAIL =================

export function getClaimById(
  claimId: string,
  userId: string
): Claim | undefined {
  if (!userId) return undefined

  return claims.find(
    (claim) =>
      claim.id === claimId &&
      (
        claim.ownerId === userId ||
        claim.claimantId === userId
      )
  )
}

// ================= HANDOVER STATUS =================

export function getHandoverStatus(
  claim: Claim
): HandoverStatus {
  if (
    claim.finderConfirmedAt &&
    claim.claimantConfirmedAt
  ) {
    return 'COMPLETED'
  }

  if (
    claim.finderConfirmedAt ||
    claim.claimantConfirmedAt
  ) {
    return 'IN_PROGRESS'
  }

  return 'PENDING'
}

// ================= CONFIRM HANDOVER =================

export function confirmHandover(
  claimId: string,
  userId: string
): Claim {
  ensureMockMode()

  const claim = getClaimById(
    claimId,
    userId
  )

  if (!claim) {
    throw new Error(
      'Bạn không có quyền xác nhận bàn giao.'
    )
  }

  if (claim.status !== 'APPROVED') {
    throw new Error(
      'Yêu cầu nhận đồ chưa được chấp thuận.'
    )
  }

  const report = getReportById(
    claim.reportId
  )

  if (
    !report ||
    report.type !== 'FOUND' ||
    !claim.ownerId ||
    report.ownerId !== claim.ownerId
  ) {
    throw new Error(
      'Thông tin bài đăng không hợp lệ.'
    )
  }

  const isFinder =
    claim.ownerId === userId

  const isClaimant =
    claim.claimantId === userId

  if (!isFinder && !isClaimant) {
    throw new Error(
      'Bạn không có quyền xác nhận.'
    )
  }

  // Không cập nhật lại nếu đã xác nhận
  if (
    (isFinder && claim.finderConfirmedAt) ||
    (isClaimant && claim.claimantConfirmedAt)
  ) {
    return claim
  }

  if (report.status === 'COMPLETED') {
    throw new Error(
      'Vật phẩm đã hoàn tất bàn giao.'
    )
  }

  const now = new Date().toISOString()

  const updatedClaim: Claim = {
    ...claim,
    updatedAt: now,
  }

  // Người nhặt xác nhận đã giao
  if (isFinder) {
    updatedClaim.finderConfirmedAt = now
  }

  // Người mất xác nhận đã nhận
  if (isClaimant) {
    updatedClaim.claimantConfirmedAt = now
  }

  // Hoàn tất khi cả hai cùng xác nhận
  if (
    updatedClaim.finderConfirmedAt &&
    updatedClaim.claimantConfirmedAt
  ) {
    updatedClaim.completedAt = now

    markReportCompleted(
      report.id,
      claim.ownerId,
      now
    )
  }

  claims = claims.map((item) =>
    item.id === claimId
      ? updatedClaim
      : item
  )

  if (updatedClaim.completedAt) {

    // Thông báo hoàn tất cho cả hai người
    const recipients = [
      claim.ownerId,
      claim.claimantId,
    ]

    recipients.forEach((recipientId) => {

      pushNotification({
        recipientId,
        type: 'HANDOVER_COMPLETED',
        title: 'Bàn giao thành công',
        message:
          `Vật phẩm "${report.title}" ` +
          `đã hoàn tất bàn giao.`,
        link: `/handover/${claim.id}`,
      })

    })

  } else {

    // Thông báo cho người chưa xác nhận
    pushNotification({
      recipientId:
        isFinder
          ? claim.claimantId
          : claim.ownerId,

      type: 'HANDOVER_CONFIRMED',

      title: 'Cập nhật tiến độ bàn giao',

      message:
        isFinder
          ? `Người nhặt đã xác nhận giao "${report.title}".`
          : `Người nhận đã xác nhận nhận "${report.title}".`,

      link: `/handover/${claim.id}`,
    })

  }

  return updatedClaim
}
