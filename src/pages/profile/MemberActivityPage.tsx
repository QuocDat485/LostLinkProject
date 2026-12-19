import { useState } from 'react'
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Inbox, ShieldCheck, RefreshCw } from 'lucide-react'
import { memberService } from '../../services/memberService'
import { memberKey } from '../../hooks/useMember'
import ErrorState from '../../components/common/ErrorState'
import LoadingState from '../../components/common/LoadingState'
import { notificationText } from '../../utils/displayLabels'

const eventLabels: Record<string, string> = {
  CLAIM_SUBMITTED: 'Đã gửi yêu cầu nhận đồ', CLAIM_ACCEPTED: 'Yêu cầu được chấp nhận',
  CLAIM_REJECTED: 'Yêu cầu bị từ chối', CLAIM_CANCELLED: 'Yêu cầu đã hủy',
  HANDOVER_CONFIRMED: 'Đã xác nhận bàn giao', HANDOVER_COMPLETED: 'Hoàn tất bàn giao', REPORT_CLOSED: 'Đã đóng bài đăng',
}

export default function MemberActivityPage() {
  const [kind, setKind] = useState<'notifications' | 'history'>('notifications')
  const cache = useQueryClient()
  const query = useInfiniteQuery({
    queryKey: [...memberKey, kind], initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam, signal }) => memberService.events(kind, pageParam, signal), getNextPageParam: page => page.nextToken ?? undefined,
    refetchOnWindowFocus: true, refetchOnMount: 'always',
  })
  const read = useMutation({ mutationFn: (id: string) => memberService.read(id), onSuccess: () => cache.invalidateQueries({ queryKey: [...memberKey, 'notifications'] }) })
  const items = [...new Map(query.data?.pages.flatMap(page => page.items).map(item => [kind === 'notifications' ? item.notificationId : item.eventId, item]) || []).values()]
  return <main className="mx-auto max-w-4xl px-4 py-6 sm:px-6">
    <section className="rounded-2xl bg-primary-light p-5"><div className="flex items-center gap-3"><ShieldCheck className="shrink-0 text-primary" /><div><h1 className="text-2xl font-bold">Hoạt động của tôi</h1><p className="mt-1 text-sm text-text-secondary">Theo dõi yêu cầu nhận đồ, bàn giao và bài đăng của bạn.</p></div></div></section>
    <nav className="my-5 flex flex-wrap items-center gap-2">{([['notifications', 'Thông báo nhận đồ'], ['history', 'Lịch sử']] as const).map(([value, label]) => <button key={value} onClick={() => { setKind(value); read.reset() }} aria-pressed={kind === value} className="rounded-lg border border-border bg-white px-4 py-2 text-sm font-medium aria-pressed:bg-primary aria-pressed:text-white">{label}</button>)}<Link to="/claims" className="rounded-lg border border-border bg-white px-4 py-2 text-sm text-primary">Yêu cầu nhận đồ</Link><button disabled={query.isFetching} className="ml-auto rounded-lg border border-border bg-white p-2 text-primary disabled:opacity-50" aria-label="Làm mới" onClick={() => void query.refetch()}><RefreshCw size={18} /></button></nav>
    {query.isPending && <LoadingState />}{query.isError && <ErrorState error={query.error} onRetry={() => void query.refetch()} />}{read.isError && <ErrorState error={read.error} />}
    <ul className="space-y-3">{items.map(item => <li key={kind === 'notifications' ? item.notificationId : item.eventId} className={`rounded-xl border p-4 ${kind === 'notifications' && item.readAt === null ? 'border-primary/20 bg-primary-light/50' : 'border-border bg-white'}`}>
      <p className="text-sm font-semibold">{eventLabels[item.eventType || ''] || 'Cập nhật hoạt động'}</p>{item.message && <p className="mt-2 text-sm leading-relaxed text-text-secondary">{notificationText(item.message, 'Bạn có thể xem thông tin mới nhất trong mục liên quan.')}</p>}<p className="mt-2 text-xs text-text-secondary">{new Date(item.createdAt).toLocaleString('vi-VN')}</p>
      <div className="mt-3 flex flex-wrap items-center gap-4 text-xs">{item.eventType?.startsWith('CLAIM_') || item.eventType?.startsWith('HANDOVER_') ? <Link to="/claims" className="font-semibold text-primary hover:underline">Xem yêu cầu nhận đồ</Link> : item.eventType === 'REPORT_CLOSED' ? <Link to="/my-reports" className="font-semibold text-primary hover:underline">Xem bài đăng của tôi</Link> : null}
      {kind === 'notifications' && (item.readAt === null && item.notificationId ? <button disabled={read.isPending} onClick={() => read.mutate(item.notificationId!)} className="font-semibold text-primary hover:underline disabled:opacity-50">Đánh dấu đã đọc</button> : <span className="text-text-muted">Đã đọc</span>)}</div>
    </li>)}</ul>
    {!query.isPending && !query.isError && !items.length && <section className="mt-5 rounded-xl border border-dashed border-border bg-white p-8 text-center"><div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-primary-light text-primary"><Inbox size={28} /></div><h2 className="mt-4 text-lg font-semibold">Chưa có hoạt động nào</h2></section>}
    {query.hasNextPage && <button disabled={query.isFetching} onClick={() => void query.fetchNextPage()} className="mt-5 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Tải thêm</button>}
  </main>
}
