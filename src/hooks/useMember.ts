import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { memberService, mergeMemberReports } from '../services/memberService'
import type { MemberReport, MemberType } from '../services/memberService'
import type { Report } from '../types/report'
import { useAuth } from '../context/auth-context'

export const memberKey = ['lostlink', 'member2'] as const
export const categoryLabels = { WALLET: 'Ví & phụ kiện', PHONE: 'Điện tử', KEYS: 'Chìa khóa', DOCUMENT: 'Giấy tờ', BAG: 'Balo & túi', OTHER: 'Khác' } as const
function localCalendarDate(value?: string) {
  if (!value) return undefined
  const date = new Date(value)
  if (!Number.isFinite(date.getTime())) return undefined
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 10)
}
export function memberCard(item: MemberReport): Report {
  return { source: 'member2', imageIds: item.imageIds, id: item.reportId, type: item.type, title: item.title, category: categoryLabels[item.category || 'OTHER'] || categoryLabels.OTHER, location: item.location || '', description: item.description || '', createdAt: item.createdAt, postedLabel: new Date(item.createdAt).toLocaleString('vi-VN'), occurredDate: localCalendarDate(item.occurredAt), ownerId: item.ownerId, status: item.status }
}
export function useMemberFeed(type: MemberType) {
  const { isAuthenticated } = useAuth()
  return useInfiniteQuery({ queryKey: [...memberKey, 'feed', type], initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam, signal }) => memberService.list(type, pageParam, signal),
    getNextPageParam: page => page.nextToken ?? undefined, enabled: isAuthenticated })
}
export function useMemberDetail(id: string) {
  return useQuery({ queryKey: [...memberKey, 'report', id], queryFn: ({ signal }) => memberService.detail(id, signal), enabled: !!id })
}
export function useMemberReports() {
  const lost = useMemberFeed('LOST'), found = useMemberFeed('FOUND')
  const items = [...(lost.data?.pages.flatMap(p => p.items) || []), ...(found.data?.pages.flatMap(p => p.items) || [])]
  const data = mergeMemberReports(items).map(memberCard)
  return { data, isPending: lost.isPending || found.isPending, isError: lost.isError || found.isError, error: lost.error || found.error,
    refetch: () => Promise.all([lost.refetch(), found.refetch()]), hasNextPage: lost.hasNextPage || found.hasNextPage,
    isFetchingNextPage: lost.isFetchingNextPage || found.isFetchingNextPage,
    fetchNextPage: () => Promise.all([...(lost.hasNextPage ? [lost.fetchNextPage()] : []), ...(found.hasNextPage ? [found.fetchNextPage()] : [])]) }
}
