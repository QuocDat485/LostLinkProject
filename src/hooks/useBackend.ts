import {
  useQuery,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query'

import { backend } from '../services/api/backend'
import { env } from '../config/env'

import type {
  CreateReportInput,
  UpdateReportInput,
} from '../types/report'

import type {
  CreateClaimInput,
} from '../types/claim'

import type {
  SendMessageInput,
} from '../types/message'

import type {
  SearchFilter,
} from '../services/searchService'

const ROOT_KEY = ['lostlink'] as const

// ================= SHARED QUERY =================

function useBackendQuery<T>(
  key: readonly unknown[],
  loader: () => Promise<T>,
  enabled = true
) {
  return useQuery({
    queryKey: [...ROOT_KEY, ...key],
    queryFn: loader,
    enabled,

    // Mock data còn có các màn hình
    // sử dụng service đồng bộ.
    staleTime: env.useMock ? 0 : 30_000,

    refetchOnMount:
      env.useMock ? 'always' : true,
  })
}

// ================= SHARED MUTATION =================

function useBackendMutation<TInput, TResult>(
  mutationFn: (input: TInput) => Promise<TResult>
) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn,
    retry: false,

    onSuccess: () => {
      return queryClient.invalidateQueries({
        queryKey: ROOT_KEY,
      })
    },
  })
}

// ================= REPORT QUERIES =================

export function useReports() {
  return useBackendQuery(
    ['reports'],
    backend.getReports
  )
}

export function useReportDetail(id: string) {
  return useBackendQuery(
    ['reports', id],
    async () => (await backend.getReportById(id)) ?? null,
    !!id
  )
}

export function useMyReports(userId: string) {
  return useBackendQuery(
    ['my-reports', userId],
    () => backend.getMyReports(userId),
    !!userId
  )
}

export function useReportPermission(
  reportId: string,
  userId: string
) {
  return useBackendQuery(
    ['report-permission', reportId, userId],
    () => backend.getReportPermission(
      reportId,
      userId
    ),
    !!reportId && !!userId
  )
}

// ================= REPORT MUTATIONS =================

export function useCreateReport() {
  return useBackendMutation(
    (input: CreateReportInput) =>
      backend.createReport(input)
  )
}

export function useUpdateReport() {
  return useBackendMutation(
    (input: {
      reportId: string
      userId: string
      data: UpdateReportInput
    }) =>
      backend.updateReport(
        input.reportId,
        input.userId,
        input.data
      )
  )
}

export function useDeleteReport() {
  return useBackendMutation(
    (input: {
      reportId: string
      userId: string
    }) =>
      backend.deleteReport(
        input.reportId,
        input.userId
      )
  )
}

// ================= SEARCH & MATCHING =================

export function useSearchReports() {
  return useMutation({
    mutationFn: (input: {
      query: string
      type: SearchFilter
    }) =>
      backend.searchReports(
        input.query,
        input.type
      ),

    retry: false,
  })
}

export function useMatches(userId: string) {
  return useBackendQuery(
    ['matches', userId],
    () => backend.getMyMatches(userId),
    !!userId
  )
}

// ================= CLAIM QUERIES =================

export function useMyClaims(userId: string) {
  return useBackendQuery(
    ['claims', 'sent', userId],
    () => backend.getMyClaims(userId),
    !!userId
  )
}

export function useReceivedClaims(userId: string) {
  return useBackendQuery(
    ['claims', 'received', userId],
    () => backend.getReceivedClaims(userId),
    !!userId
  )
}

export function useClaimDetail(
  claimId: string,
  userId: string
) {
  return useBackendQuery(
    ['claim-detail', claimId, userId],

    async () => (await backend.getClaimById(
      claimId,
      userId
    )) ?? null,

    !!claimId && !!userId
  )
}

export function useReportClaimState(
  reportId: string,
  userId: string
) {
  return useBackendQuery(
    ['report-claim-state', reportId, userId],

    () => backend.getReportClaimState(
      reportId,
      userId
    ),

    !!reportId
  )
}

// ================= CLAIM MUTATIONS =================

export function useCreateClaim() {
  return useBackendMutation(
    (input: CreateClaimInput) =>
      backend.createClaim(input)
  )
}

export function useReviewClaim() {
  return useBackendMutation(
    (input: {
      claimId: string
      userId: string
      decision: 'APPROVED' | 'REJECTED'
      rejectionReason?: string
    }) =>
      backend.reviewClaim(
        input.claimId,
        input.userId,
        input.decision,
        input.rejectionReason
      )
  )
}

// ================= HANDOVER =================

export function useConfirmHandover() {
  return useBackendMutation(
    (input: {
      claimId: string
      userId: string
    }) =>
      backend.confirmHandover(
        input.claimId,
        input.userId
      )
  )
}

// ================= NOTIFICATIONS =================

export function useNotifications(userId: string) {
  return useBackendQuery(
    ['notifications', userId],

    () => backend.getNotifications(userId),

    !!userId
  )
}

export function useUnreadCount(userId: string) {
  return useBackendQuery(
    ['notifications-unread', userId],

    () => backend.getUnreadCount(userId),

    !!userId
  )
}

export function useMarkNotificationRead() {
  return useBackendMutation(
    (input: {
      notificationId: string
      userId: string
    }) =>
      backend.markNotificationRead(
        input.notificationId,
        input.userId
      )
  )
}

export function useMarkAllNotificationsRead() {
  return useBackendMutation(
    (userId: string) =>
      backend.markAllNotificationsRead(userId)
  )
}

// ================= CONVERSATIONS =================

export function useConversations(userId: string) {
  return useBackendQuery(
    ['conversations', userId],

    () => backend.getConversations(userId),

    !!userId
  )
}

export function useMessages(
  conversationId: string,
  userId: string
) {
  return useBackendQuery(
    ['messages', conversationId, userId],

    () => backend.getMessages(
      conversationId,
      userId
    ),

    !!conversationId && !!userId
  )
}

export function useSendMessage() {
  return useBackendMutation(
    (input: SendMessageInput) =>
      backend.sendMessage(input)
  )
}
