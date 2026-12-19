import { fetchAuthSession } from 'aws-amplify/auth'
import { env } from '../config/env'
import { createApiClient } from './api/apiClient'
import type { AxiosInstance } from 'axios'

export type MemberType = 'LOST' | 'FOUND'
export type MemberStatus = 'OPEN' | 'RESERVED' | 'RESOLVED' | 'CLOSED'
export const categoryNames = { WALLET: 'Ví', PHONE: 'Điện thoại', KEYS: 'Chìa khóa', DOCUMENT: 'Giấy tờ', BAG: 'Balo & túi', OTHER: 'Khác' }
export const memberCategories = ['WALLET', 'PHONE', 'KEYS', 'DOCUMENT', 'BAG', 'OTHER'] as const
export type MemberCategory = typeof memberCategories[number]
export interface MemberInput {
  type: MemberType; title: string; description: string; category: MemberCategory; location: string; occurredAt: string
}
export interface MemberReport extends Omit<MemberInput, 'description' | 'occurredAt' | 'category' | 'location'> {
  reportId: string; status: MemberStatus; createdAt: string; description?: string; occurredAt?: string;
  category?: MemberCategory; location?: string; ownerId?: string; version?: number; imageIds?: string[]
}
export interface MemberEvent {
  notificationId?: string; claimId?: string; reportId?: string; status?: string; version?: number;
  eventId?: string; eventType?: string; entityId?: string; message?: string; kind?: string; createdAt: string; readAt?: string | null
}
export type CloseReason = 'NO_LONGER_NEEDED' | 'FOUND_ELSEWHERE' | 'DUPLICATE'
export type ClaimStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'CANCELLED' | 'COMPLETED'
export type ClaimAction = 'accept' | 'reject' | 'cancel'
export interface VerificationAnswers { hiddenDetail: string; lostLocation: string; lostTime: string }
export interface ClaimState { claimId: string; reportId: string; status: ClaimStatus; version: number; matchId?: string | null }
export interface MemberClaim extends ClaimState { createdAt: string; claimantId?: string }
export interface HandoverState { status: 'AWAITING_HANDOVER' | 'COMPLETED'; ownerConfirmed: boolean; claimantConfirmed: boolean; version: number }
export interface MemberClaimDetail extends MemberClaim { claimantId: string; verificationAnswers: VerificationAnswers; handover?: HandoverState | null }
export interface HandoverResult extends HandoverState { matchId: string; claimId: string; reportId: string }
export const claimStatusLabels: Record<ClaimStatus, string> = { PENDING: 'Chờ xét duyệt', ACCEPTED: 'Đã chấp nhận', REJECTED: 'Đã từ chối', CANCELLED: 'Đã hủy', COMPLETED: 'Đã hoàn tất' }
const closeReasons: CloseReason[] = ['NO_LONGER_NEEDED', 'FOUND_ELSEWHERE', 'DUPLICATE']

function requireVersion(version: number) {
  if (!Number.isInteger(version) || version < 1) throw new Error('Thiếu phiên bản dữ liệu hợp lệ. Vui lòng tải lại.')
}
function businessId(id: string) {
  if (typeof id !== 'string' || !id.trim() || id.startsWith('mem2-')) throw new Error('Mã nghiệp vụ không hợp lệ.')
  return encodeURIComponent(id)
}
export function validateVerificationAnswers(input: VerificationAnswers): VerificationAnswers {
  const answers = { hiddenDetail: input.hiddenDetail.trim(), lostLocation: input.lostLocation.trim(), lostTime: input.lostTime.trim() }
  if (answers.hiddenDetail.length < 5 || answers.hiddenDetail.length > 500 || answers.lostLocation.length < 2 || answers.lostLocation.length > 200 || answers.lostTime.length < 2 || answers.lostTime.length > 100) throw new Error('Kiểm tra đặc điểm bí mật (5–500), nơi mất (2–200) và thời gian mất (2–100 ký tự).')
  return answers
}
function parseClaimState(data: unknown): ClaimState {
  const row = data as ClaimState
  if (!row || typeof row.claimId !== 'string' || !row.claimId || typeof row.reportId !== 'string' || !row.reportId || !Object.hasOwn(claimStatusLabels, row.status)) throw new Error('Phản hồi yêu cầu nhận đồ không hợp lệ.')
  requireVersion(row.version)
  businessId(row.claimId); businessId(row.reportId)
  if (row.matchId != null) businessId(row.matchId)
  return row
}
function parseClaim(data: unknown): MemberClaim {
  const state = parseClaimState(data) as MemberClaim
  if (typeof state.createdAt !== 'string' || (state.claimantId !== undefined && typeof state.claimantId !== 'string')) throw new Error('Thông tin yêu cầu nhận đồ không hợp lệ.')
  return state
}
function parseHandover(data: unknown): HandoverState {
  const state = data as HandoverState
  if (!state || !['AWAITING_HANDOVER', 'COMPLETED'].includes(state.status) || typeof state.ownerConfirmed !== 'boolean' || typeof state.claimantConfirmed !== 'boolean' || (state.status === 'COMPLETED' && (!state.ownerConfirmed || !state.claimantConfirmed))) throw new Error('Phản hồi bàn giao không hợp lệ.')
  requireVersion(state.version)
  return state
}
function parseClaimDetail(data: unknown): MemberClaimDetail {
  const row = parseClaim(data) as MemberClaimDetail
  if (typeof row.claimantId !== 'string' || !row.claimantId || !row.verificationAnswers || !['hiddenDetail', 'lostLocation', 'lostTime'].every(key => typeof row.verificationAnswers[key as keyof VerificationAnswers] === 'string')) throw new Error('Chi tiết yêu cầu nhận đồ không hợp lệ.')
  if (row.handover != null) parseHandover(row.handover)
  return row
}
export interface Page<T> { items: T[]; nextToken: string | null }
export interface UploadTicket { uploadUrl: string; imageId: string; objectKey: string; expiresIn: number; requiredHeaders: Record<string, string> }
export function parsePage<T>(data: unknown): Page<T> {
  const page = data as Page<T>
  if (!page || !Array.isArray(page.items) || !(page.nextToken === null || typeof page.nextToken === 'string')) throw new Error('Phản hồi phân trang Member 2 không hợp lệ.')
  return page
}
function parseBusinessEvent(data: unknown, notification: boolean): MemberEvent {
  const row = data as MemberEvent
  if (!row || !['eventId', 'eventType', 'entityId', 'message', 'createdAt', 'kind'].every(key => typeof row[key as keyof MemberEvent] === 'string') || (notification && (typeof row.notificationId !== 'string' || !row.notificationId || (row.readAt !== null && typeof row.readAt !== 'string')))) throw new Error('Phản hồi hoạt động nghiệp vụ không hợp lệ.')
  return row
}
export function mergeMemberReports(items: MemberReport[]) {
  return [...new Map(items.map(item => [item.reportId, item])).values()]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}
export function createMemberService(client: AxiosInstance) {
  const reportPath = (id: string) => '/reports/' + businessId(id)
  const claimPath = (id: string) => '/claims/' + businessId(id)
  return {
    async list(type: MemberType, nextToken?: string, signal?: AbortSignal) {
      return parsePage<MemberReport>((await client.get('/reports', { params: { type, status: 'OPEN', limit: 20, nextToken }, signal })).data)
    },
    async detail(id: string, signal?: AbortSignal): Promise<MemberReport> {
      const { data } = await client.get(reportPath(id), { signal })
      if (!data || data.reportId !== id || !Number.isInteger(data.version) || data.version < 1) throw new Error('Chi tiết Member 2 không hợp lệ.')
      return data
    },
    async create(input: MemberInput): Promise<MemberReport> {
      const { type, title, description, category, location, occurredAt } = input
      const { data } = await client.post('/reports', { type, title, description, category, location, occurredAt })
      if (!data || typeof data.reportId !== 'string' || !data.reportId) throw new Error('Phản hồi tạo bài Member 2 không hợp lệ. Kiểm tra Bài đăng của tôi trước khi gửi lại.')
      return data
    },
    async update(id: string, expectedVersion: number, input: Omit<MemberInput, 'type'>): Promise<MemberReport> {
      const { title, description, category, location, occurredAt } = input
      return (await client.patch(reportPath(id), { expectedVersion, title, description, category, location, occurredAt })).data
    },
    async close(id: string, expectedVersion: number, reason: CloseReason) {
      requireVersion(expectedVersion)
      if (!closeReasons.includes(reason)) throw new Error('Lý do đóng bài không hợp lệ.')
      return (await client.post(reportPath(id) + '/close', { expectedVersion, reason })).data
    },
    async uploadTicket(id: string, file: File): Promise<UploadTicket> {
      const { data } = await client.post(reportPath(id) + '/uploads', { contentType: file.type, size: file.size })
      if (typeof data?.uploadUrl !== 'string' || typeof data.imageId !== 'string' || !data.imageId || typeof data.objectKey !== 'string' || !data.objectKey || data.requiredHeaders?.['Content-Type'] !== file.type || data.requiredHeaders?.['If-None-Match'] !== '*') throw new Error('Phản hồi presigned upload không hợp lệ.')
      return data
    },
    async confirm(id: string, imageId: string) {
      return (await client.post(reportPath(id) + '/images/confirm', { imageId })).data
    },
    async imageUrl(id: string, imageId: string, signal?: AbortSignal): Promise<string> {
      const { data } = await client.get(reportPath(id) + '/images/' + encodeURIComponent(imageId) + '/url', { signal })
      const url = new URL(data.downloadUrl)
      if (url.protocol !== 'https:') throw new Error('Địa chỉ ảnh không hợp lệ.')
      return url.toString()
    },
    async mine(nextToken?: string, signal?: AbortSignal) {
      return parsePage<MemberReport>((await client.get('/me/reports', { params: { limit: 20, nextToken }, signal })).data)
    },
    async createClaim(reportId: string, input: VerificationAnswers): Promise<MemberClaim> {
      const { data } = await client.post(reportPath(reportId) + '/claims', { verificationAnswers: validateVerificationAnswers(input) })
      const claim = parseClaim(data)
      if (claim.reportId !== reportId || !claim.claimantId || claim.status !== 'PENDING') throw new Error('Phản hồi tạo yêu cầu không hợp lệ. Kiểm tra Yêu cầu đã gửi trước khi thử lại.')
      return claim
    },
    async sentClaims(nextToken?: string, signal?: AbortSignal) {
      const page = parsePage<unknown>((await client.get('/me/claims', { params: { limit: 20, nextToken }, signal })).data)
      return { ...page, items: page.items.map(parseClaim) }
    },
    async reportClaims(reportId: string, nextToken?: string, signal?: AbortSignal) {
      const page = parsePage<unknown>((await client.get(reportPath(reportId) + '/claims', { params: { limit: 20, nextToken }, signal })).data)
      const items = page.items.map(parseClaim)
      if (items.some(item => item.reportId !== reportId)) throw new Error('Danh sách yêu cầu không thuộc bài đăng này.')
      return { ...page, items }
    },
    async claimDetail(claimId: string, signal?: AbortSignal) {
      const claim = parseClaimDetail((await client.get(claimPath(claimId), { signal })).data)
      if (claim.claimId !== claimId) throw new Error('Mã yêu cầu không khớp với phản hồi.')
      return claim
    },
    async actOnClaim(claimId: string, action: ClaimAction, expectedVersion: number) {
      requireVersion(expectedVersion)
      if (!['accept', 'reject', 'cancel'].includes(action)) throw new Error('Thao tác yêu cầu không hợp lệ.')
      const result = parseClaimState((await client.post(claimPath(claimId) + '/' + action, { expectedVersion })).data)
      const expectedStatus = { accept: 'ACCEPTED', reject: 'REJECTED', cancel: 'CANCELLED' }[action]
      if (result.claimId !== claimId || result.status !== expectedStatus || (action === 'accept' && !result.matchId)) throw new Error('Phản hồi cập nhật yêu cầu không hợp lệ. Vui lòng tải lại.')
      return result
    },
    async confirmHandover(matchId: string, claimId: string, reportId: string): Promise<HandoverResult> {
      const { data } = await client.post('/matches/' + businessId(matchId) + '/confirm', {})
      const result = parseHandover(data) as HandoverResult
      if (result.matchId !== matchId || result.claimId !== claimId || result.reportId !== reportId) throw new Error('Phản hồi bàn giao không khớp yêu cầu.')
      return result
    },
    async events(kind: 'notifications' | 'history' | 'claims', nextToken?: string, signal?: AbortSignal) {
      const page = parsePage<MemberEvent>((await client.get('/me/' + kind, { params: { limit: 20, nextToken }, signal })).data)
      return kind === 'claims' ? page : { ...page, items: page.items.map(item => parseBusinessEvent(item, kind === 'notifications')) }
    },
    async read(notificationId: string) {
      const result = parseBusinessEvent((await client.patch('/me/notifications/' + encodeURIComponent(notificationId), {})).data, true)
      if (result.notificationId !== notificationId || !result.readAt) throw new Error('Phản hồi đánh dấu đã đọc không hợp lệ.')
      return result
    },
  }
}
export const memberClient = createApiClient(env.memberApiBaseUrl, async () => {
  const session = await fetchAuthSession()
  const token = session.tokens?.accessToken
  if (!token) throw new Error('Vui lòng đăng nhập để sử dụng Member 2.')
  return token.toString()
})
export const memberService = createMemberService(memberClient)
