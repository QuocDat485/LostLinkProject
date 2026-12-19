import { selectDataSource } from './dataSource'
import { ApiError } from './apiError'

import * as reports from '../reportService'
import * as management from '../reportManagementService'
import * as claims from '../claimService'
import * as search from '../searchService'
import * as matching from '../matchingService'
import * as notifications from '../demoNotificationService'
import * as messages from '../messageService'

// Chuyển hàm đồng bộ thành hàm bất đồng bộ
function asyncify<A extends unknown[], R>(
  fn: (...args: A) => R
) {
  return async (...args: A) => {
    return await fn(...args)
  }
}

// ================= MOCK BACKEND =================

const mockBackend = {

  // Reports
  getReports: asyncify(reports.getReports),
  getReportById: asyncify(reports.getReportById),
  getMyReports: asyncify(reports.getMyReports),
  createReport: asyncify(reports.createReport),

  updateReport: asyncify(management.updateMyReport),
  deleteReport: asyncify(management.deleteMyReport),

  getReportPermission: asyncify(
    management.getReportManagementPermission
  ),

  // Search & Matching
  searchReports: asyncify(search.searchReports),
  getMyMatches: asyncify(matching.getMyMatches),

  // Claims
  createClaim: asyncify(claims.createClaim),
  getMyClaims: asyncify(claims.getMyClaims),
  getReceivedClaims: asyncify(claims.getReceivedClaims),
  getClaimById: asyncify(claims.getClaimById),
  reviewClaim: asyncify(claims.reviewClaim),

  getReportClaimState: async (
    reportId: string,
    userId: string
  ) => ({
    alreadyClaimed:
      !!userId &&
      claims.hasActiveClaim(reportId, userId),

    alreadyApproved:
      claims.hasApprovedClaim(reportId),
  }),

  // Handover
  confirmHandover: asyncify(claims.confirmHandover),

  // Notifications
  getNotifications: asyncify(
    notifications.getNotifications
  ),

  getUnreadCount: asyncify(
    notifications.getUnreadCount
  ),

  markNotificationRead: asyncify(
    notifications.markNotificationRead
  ),

  markAllNotificationsRead: asyncify(
    notifications.markAllNotificationsRead
  ),

  // Chat
  getConversations: asyncify(
    messages.getConversations
  ),

  getConversationById: asyncify(
    messages.getConversationById
  ),

  getMessages: asyncify(
    messages.getMessages
  ),

  sendMessage: asyncify(
    messages.sendMessage
  ),
}

// ================= BACKEND CONTRACT =================

export type BackendAdapter = typeof mockBackend

async function notImplemented(): Promise<never> {
  throw new ApiError(
    'API Backend chưa được tích hợp.',
    undefined,
    'API_NOT_IMPLEMENTED'
  )
}

// ================= REAL API BACKEND =================

// Thay từng hàm bằng Axios request khi có API Contract.
const apiBackend: BackendAdapter = {

  // Reports
  getReports: notImplemented,
  getReportById: notImplemented,
  getMyReports: notImplemented,
  createReport: notImplemented,
  updateReport: notImplemented,
  deleteReport: notImplemented,
  getReportPermission: notImplemented,

  // Search & Matching
  searchReports: notImplemented,
  getMyMatches: notImplemented,

  // Claims
  createClaim: notImplemented,
  getMyClaims: notImplemented,
  getReceivedClaims: notImplemented,
  getClaimById: notImplemented,
  reviewClaim: notImplemented,
  getReportClaimState: notImplemented,

  // Handover
  confirmHandover: notImplemented,

  // Notifications
  getNotifications: notImplemented,
  getUnreadCount: notImplemented,
  markNotificationRead: notImplemented,
  markAllNotificationsRead: notImplemented,

  // Chat
  getConversations: notImplemented,
  getConversationById: notImplemented,
  getMessages: notImplemented,
  sendMessage: notImplemented,
}

// ================= SELECT DATA SOURCE =================

export const backend: BackendAdapter =
  selectDataSource(mockBackend, apiBackend)
