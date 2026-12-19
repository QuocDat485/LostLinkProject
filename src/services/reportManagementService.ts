import {
  getReportById,
  updateReport,
  deleteReport,
} from './reportService'

import {
  getReceivedClaims,
} from './claimService'

import {
  refreshNotifications,
} from './demoNotificationService'

import {
  REPORT_CATEGORIES,
  CAMPUS_LOCATIONS,
} from '../constants/report'

import type {
  Report,
  UpdateReportInput,
} from '../types/report'

// ================= REPORT PERMISSION =================

export function getReportManagementPermission(
  reportId: string,
  ownerId: string
): {
  allowed: boolean
  reason: string
} {
  const report = getReportById(reportId)

  if (!report) {
    return {
      allowed: false,
      reason: 'Bài đăng không tồn tại.',
    }
  }

  if (!ownerId || report.ownerId !== ownerId) {
    return {
      allowed: false,
      reason: 'Bạn không phải chủ bài đăng.',
    }
  }

  if (report.status === 'COMPLETED') {
    return {
      allowed: false,
      reason: 'Vật phẩm đã hoàn tất bàn giao.',
    }
  }

  const relatedClaims =
    getReceivedClaims(ownerId).filter(
      (claim) => claim.reportId === reportId
    )

  if (relatedClaims.length > 0) {
    return {
      allowed: false,
      reason:
        'Bài đăng đã có lịch sử yêu cầu nhận đồ.',
    }
  }

  return {
    allowed: true,
    reason: '',
  }
}

// ================= REQUIRE PERMISSION =================

function requirePermission(
  reportId: string,
  ownerId: string
) {
  const permission =
    getReportManagementPermission(
      reportId,
      ownerId
    )

  if (!permission.allowed) {
    throw new Error(permission.reason)
  }
}

// ================= UPDATE =================

export function updateMyReport(
  reportId: string,
  ownerId: string,
  input: UpdateReportInput
): Report {
  requirePermission(reportId, ownerId)

  if (!REPORT_CATEGORIES.includes(input.category)) {
    throw new Error('Danh mục không hợp lệ.')
  }

  if (!CAMPUS_LOCATIONS.includes(input.location)) {
    throw new Error('Khu vực không hợp lệ.')
  }

  const now = new Date()

  const today = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
  ].join('-')

  const occurredDate = new Date(
    `${input.occurredDate}T00:00:00`
  )

  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(input.occurredDate) ||
    Number.isNaN(occurredDate.getTime()) ||
    occurredDate.getFullYear() !== Number(input.occurredDate.slice(0, 4)) ||
    occurredDate.getMonth() + 1 !== Number(input.occurredDate.slice(5, 7)) ||
    occurredDate.getDate() !== Number(input.occurredDate.slice(8, 10)) ||
    input.occurredDate > today
  ) {
    throw new Error('Ngày xảy ra sự việc không hợp lệ.')
  }

  const updatedReport = updateReport(
    reportId,
    ownerId,
    input
  )

  refreshNotifications()

  return updatedReport
}

// ================= DELETE =================

export function deleteMyReport(
  reportId: string,
  ownerId: string
): void {
  requirePermission(reportId, ownerId)

  deleteReport(
    reportId,
    ownerId
  )

  refreshNotifications()
}
