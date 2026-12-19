import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useInfiniteQuery } from '@tanstack/react-query'
import { ArrowUpRight, Inbox, Send, ShieldCheck, RefreshCw } from 'lucide-react'
import { useAuth } from '../../context/auth-context'
import { memberKey, useMemberDetail } from '../../hooks/useMember'
import { claimStatusLabels, memberService } from '../../services/memberService'
import type { MemberClaim, MemberReport } from '../../services/memberService'
import LoadingState from '../../components/common/LoadingState'
import { reportStatusLabel } from '../../utils/displayLabels'
import ErrorState from '../../components/common/ErrorState'

const loadClass = 'rounded-lg border border-border bg-white px-4 py-2 text-sm font-semibold text-primary hover:bg-primary-light disabled:opacity-50'

function ClaimRow({ item, report }: { item: MemberClaim; report?: MemberReport }) {
  const detail = useMemberDetail(report ? '' : item.reportId)
  const title = report?.title || detail.data?.title || `Vật phẩm ${item.reportId}`
  return <Link to={'/claims/' + encodeURIComponent(item.claimId)} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-white p-3 hover:border-primary/30">
    <div className="min-w-0 flex-1"><span className="rounded-full bg-primary-light px-2.5 py-1 text-xs font-semibold text-primary">{claimStatusLabels[item.status]}</span><p className="mt-2 break-words text-sm font-medium">{title}</p><p className="mt-1 text-xs text-text-secondary">{new Date(item.createdAt).toLocaleString('vi-VN')}</p><p className="mt-1 break-all text-xs text-text-muted">Mã yêu cầu: {item.claimId}</p></div>
    <span className="flex items-center gap-1 text-xs font-semibold text-primary">Xem chi tiết <ArrowUpRight size={15} /></span>
  </Link>
}

function ClaimRows({ items, report }: { items: MemberClaim[]; report?: MemberReport }) {
  return <div className="space-y-2">{items.map(item => <ClaimRow key={item.claimId} item={item} report={report} />)}</div>
}

function EmptyClaims({ message }: { message: string }) {
  return <div className="rounded-xl border border-dashed border-border bg-white p-7 text-center"><Inbox className="mx-auto text-primary" size={28} /><p className="mt-3 text-sm text-text-secondary">{message}</p></div>
}

function SentClaims() {
  const query = useInfiniteQuery({ queryKey: [...memberKey, 'sent-claims'], initialPageParam: undefined as string | undefined, queryFn: ({ pageParam, signal }) => memberService.sentClaims(pageParam, signal), getNextPageParam: page => page.nextToken ?? undefined, refetchOnWindowFocus: true })
  const items = [...new Map(query.data?.pages.flatMap(page => page.items).map(item => [item.claimId, item]) || []).values()]
  return <section className="mt-5 space-y-3">
    <div className="flex items-center justify-between"><h2 className="font-semibold">Yêu cầu đã gửi ({items.length})</h2><button disabled={query.isFetching} onClick={() => void query.refetch()} className={loadClass}><RefreshCw className="inline mr-1" size={15} />Làm mới</button></div>
    {query.isPending && <LoadingState />}{query.isError && <ErrorState error={query.error} onRetry={() => void query.refetch()} />}
    <ClaimRows items={items} />
    {!query.isPending && !query.isError && !items.length && <EmptyClaims message="Chưa tìm thấy yêu cầu nhận đồ." />}
    {query.hasNextPage && <button disabled={query.isFetching} onClick={() => void query.fetchNextPage()} className={loadClass}>Tải thêm yêu cầu</button>}
  </section>
}

function ReceivedReport({ report }: { report: MemberReport }) {
  const query = useInfiniteQuery({ queryKey: [...memberKey, 'report-claims', report.reportId], initialPageParam: undefined as string | undefined, queryFn: ({ pageParam, signal }) => memberService.reportClaims(report.reportId, pageParam, signal), getNextPageParam: page => page.nextToken ?? undefined, refetchOnWindowFocus: true })
  const items = [...new Map(query.data?.pages.flatMap(page => page.items).map(item => [item.claimId, item]) || []).values()]
  return <section className="space-y-3 rounded-xl border border-border bg-white p-4">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><Link to={'/reports/' + encodeURIComponent(report.reportId)} className="font-semibold hover:text-primary">{report.title}</Link><p className="mt-1 text-xs text-text-secondary">{reportStatusLabel(report.status, report.type)} · {items.length} yêu cầu đã hiển thị</p></div><button disabled={query.isFetching} onClick={() => void query.refetch()} className={loadClass}>Làm mới</button></div>
    {query.isPending && <LoadingState />}{query.isError && <ErrorState error={query.error} onRetry={() => void query.refetch()} />}
    <ClaimRows items={items} report={report} />
    {!query.isPending && !query.isError && !items.length && <p className="text-sm text-text-secondary">Chưa tìm thấy yêu cầu nhận đồ.</p>}
    {query.hasNextPage && <button disabled={query.isFetching} onClick={() => void query.fetchNextPage()} className={loadClass}>Tải thêm yêu cầu</button>}
  </section>
}

function ReceivedClaims() {
  const { user } = useAuth()
  const query = useInfiniteQuery({ queryKey: [...memberKey, 'mine'], initialPageParam: undefined as string | undefined, queryFn: ({ pageParam, signal }) => memberService.mine(pageParam, signal), getNextPageParam: page => page.nextToken ?? undefined, refetchOnWindowFocus: true })
  const reports = [...new Map(query.data?.pages.flatMap(page => page.items).map(item => [item.reportId, item]) || []).values()].filter(report => report.type === 'FOUND' && (!report.ownerId || report.ownerId === user?.userId))
  return <section className="mt-5 space-y-3">
    <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold">Yêu cầu nhận được</h2><button disabled={query.isFetching} onClick={() => void query.refetch()} className={loadClass}><RefreshCw className="inline mr-1" size={15} />Cập nhật bài đăng</button></div>
    {query.isPending && <LoadingState />}{query.isError && <ErrorState error={query.error} onRetry={() => void query.refetch()} />}
    {reports.map(report => <ReceivedReport key={report.reportId} report={report} />)}
    {!query.isPending && !query.isError && !reports.length && <EmptyClaims message="Chưa tìm thấy bài đăng nhặt được đồ." />}
    {query.hasNextPage && <button disabled={query.isFetching} onClick={() => void query.fetchNextPage()} className={loadClass}>Tải thêm bài đăng</button>}
  </section>
}

export default function ClaimReviewPage() {
  const [params, setParams] = useSearchParams()
  const [tab, setTab] = useState<'sent' | 'received'>(params.get('tab') === 'received' ? 'received' : 'sent')
  function changeTab(value: typeof tab) { setTab(value); setParams({ tab: value }, { replace: true }) }
  return <main className="bg-background"><div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
    <section className="flex items-start gap-3"><div className="rounded-xl bg-primary-light p-3 text-primary"><ShieldCheck size={26} /></div><div><h1 className="text-2xl font-bold tracking-tight">Quản lý yêu cầu nhận đồ</h1><p className="mt-1 text-sm text-text-secondary">Theo dõi và xét duyệt yêu cầu xác minh quyền sở hữu.</p></div></section>
    <div className="mt-5 flex flex-wrap gap-1 rounded-xl border border-border bg-white p-1.5">
      {([['sent', 'Yêu cầu đã gửi', Send], ['received', 'Yêu cầu nhận được', Inbox]] as const).map(([value, label, Icon]) => <button key={value} aria-pressed={tab === value} onClick={() => changeTab(value)} className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold transition ${tab === value ? 'bg-primary text-white' : 'text-text-secondary hover:bg-primary-light'}`}><Icon size={17} />{label}</button>)}
    </div>
    {tab === 'sent' ? <SentClaims /> : <ReceivedClaims />}
  </div></main>
}
