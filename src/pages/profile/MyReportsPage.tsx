import { useState } from 'react'
import { useInfiniteQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import {
  Plus, Search, Package, Layers, CircleCheck, Pencil,
  MapPin, Clock3, ArrowUpRight, ShieldCheck, Sparkles, SearchX,
} from 'lucide-react'
import { memberService } from '../../services/memberService'
import type { MemberReport, MemberStatus } from '../../services/memberService'
import { memberKey, useMemberDetail, categoryLabels } from '../../hooks/useMember'
import MemberImage from '../../components/common/MemberImage'
import ErrorState from '../../components/common/ErrorState'
import LoadingState from '../../components/common/LoadingState'
import { matchesSearch } from '../../utils/search'
import { reportTypeLabel, reportStatusLabel } from '../../utils/displayLabels'

const statusLabels: Record<MemberStatus, string> = {
  OPEN: 'Đang tìm kiếm', RESERVED: 'Đang chờ bàn giao', RESOLVED: 'Đã bàn giao', CLOSED: 'Đã đóng',
}
const typeFilters = [
  ['ALL', 'Tất cả'], ['LOST', 'Đồ bị mất'], ['FOUND', 'Đồ nhặt được'],
] as const

export default function MyReportsPage() {
  const [search, setSearch] = useState('')
  const [type, setType] = useState<'ALL' | 'LOST' | 'FOUND'>('ALL')
  const [status, setStatus] = useState<'ALL' | MemberStatus>('ALL')
  const query = useInfiniteQuery({
    queryKey: [...memberKey, 'mine'],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam, signal }) => memberService.mine(pageParam, signal),
    getNextPageParam: page => page.nextToken ?? undefined,
  })
  const reports = [...new Map(query.data?.pages.flatMap(page => page.items).map(item => [item.reportId, item]) || []).values()]
  const filtered = reports.filter(item =>
    (type === 'ALL' || item.type === type) &&
    (status === 'ALL' || item.status === status) &&
    matchesSearch(search, [item.title]),
  )
  const statistics = [
    { label: 'Tổng bài đăng', value: reports.length, icon: Layers, color: 'bg-primary-light text-primary' },
    { label: 'Đồ bị mất', value: reports.filter(item => item.type === 'LOST').length, icon: Search, color: 'bg-red-50 text-red-600' },
    { label: 'Đồ nhặt được', value: reports.filter(item => item.type === 'FOUND').length, icon: Package, color: 'bg-emerald-50 text-emerald-700' },
    { label: 'Đã xử lý', value: reports.filter(item => item.status === 'RESOLVED' || item.status === 'CLOSED').length, icon: CircleCheck, color: 'bg-primary-light text-primary' },
  ]
  return (
    <main className="bg-background">
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <section className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-primary-light p-3 text-primary"><Layers size={25} /></div>
            <div><h1 className="text-2xl font-bold tracking-tight">Bài đăng của tôi</h1><p className="mt-1 text-sm text-text-secondary">Quản lý vật phẩm và theo dõi quá trình nhận lại đồ.</p></div>
          </div>
          <Link to="/reports/create?type=LOST" className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark"><Plus size={17} />Đăng bài mới</Link>
        </section>

        <section className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {statistics.map(item => {
            const Icon = item.icon
            return <div key={item.label} className="rounded-xl border border-border bg-white p-4"><div className={`inline-flex rounded-lg p-2 ${item.color}`}><Icon size={19} /></div><p className="mt-2 text-2xl font-bold">{query.isPending ? '—' : item.value}</p><p className="mt-1 text-xs text-text-secondary">{item.label}</p></div>
          })}
        </section>

        <section className="mt-4 grid gap-3 sm:grid-cols-2">
          <Link to="/matches" className="flex items-center gap-3 rounded-xl border border-border bg-white p-3 transition hover:border-primary/30"><div className="rounded-lg bg-primary-light p-2.5 text-primary"><Sparkles size={21} /></div><div className="min-w-0 flex-1"><p className="text-sm font-semibold">Vật phẩm được đề xuất</p><p className="mt-1 text-xs text-text-secondary">Xem các cặp vật phẩm tương đồng</p></div><ArrowUpRight size={16} className="text-primary" /></Link>
          <Link to="/claims" className="flex items-center gap-3 rounded-xl border border-border bg-white p-3 transition hover:border-primary/30"><div className="rounded-lg bg-primary-light p-2.5 text-primary"><ShieldCheck size={21} /></div><div className="min-w-0 flex-1"><p className="text-sm font-semibold">Yêu cầu nhận đồ</p><p className="mt-1 text-xs text-text-secondary">Xem yêu cầu và lịch sử hoạt động</p></div><ArrowUpRight size={16} className="text-primary" /></Link>
        </section>

        <section className="mt-6 rounded-xl border border-border bg-white p-3">
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-border bg-background px-3"><Search size={18} className="shrink-0 text-primary" /><input type="search" aria-label="Tìm bài đăng" value={search} onChange={event => setSearch(event.target.value)} placeholder="Tìm bài đăng của bạn..." className="min-w-0 flex-1 bg-transparent py-2.5 text-sm outline-none" /></div>
            <select aria-label="Lọc trạng thái" value={status} onChange={event => setStatus(event.target.value as typeof status)} className="rounded-lg border border-border bg-white px-3 py-2.5 text-sm outline-none focus:border-primary"><option value="ALL">Tất cả trạng thái</option>{Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">{typeFilters.map(([value, label]) => <button key={value} type="button" aria-pressed={type === value} onClick={() => setType(value)} className={`rounded-lg px-3 py-2 text-xs font-semibold ${type === value ? 'bg-primary text-white' : 'bg-background text-text-secondary hover:bg-primary-light'}`}>{label}</button>)}</div>
        </section>

        <div className="mt-5 flex items-center justify-between gap-3"><h2 className="text-lg font-semibold">Danh sách bài đăng</h2><span className="text-xs font-medium text-text-secondary">{filtered.length} bài đăng</span></div>
        <p className="mt-1 text-xs text-text-muted">Thống kê theo các bài đăng đang hiển thị.</p>
        {query.isPending && <div className="mt-3"><LoadingState /></div>}
        {query.isError && <div className="mt-3"><ErrorState error={query.error} onRetry={() => void query.refetch()} /></div>}
        <section className="mt-3 space-y-3">{filtered.map(report => <MyReportRow key={report.reportId} summary={report} />)}</section>
        {!query.isPending && !query.isError && !filtered.length && <div className="mt-3 rounded-xl border border-dashed border-border bg-white p-8 text-center"><SearchX size={32} className="mx-auto text-primary" /><h3 className="mt-3 font-semibold">Không tìm thấy bài đăng</h3><p className="mt-2 text-sm text-text-secondary">Chưa tìm thấy bài đăng phù hợp.</p></div>}
        {query.hasNextPage && <div className="mt-5 text-center"><button disabled={query.isFetchingNextPage} onClick={() => void query.fetchNextPage()} className="rounded-lg border border-border bg-white px-5 py-2.5 text-sm font-semibold text-primary hover:bg-primary-light disabled:opacity-50">Tải thêm bài đăng</button></div>}
      </div>
    </main>
  )
}

function MyReportRow({ summary }: { summary: MemberReport }) {
  const detail = useMemberDetail(summary.reportId)
  const item = detail.data || summary
  const path = '/reports/' + encodeURIComponent(item.reportId)
  return (
    <article className="rounded-xl border border-border bg-white p-3 sm:p-4">
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="flex h-24 w-full shrink-0 items-center justify-center overflow-hidden rounded-lg bg-primary-light text-primary sm:w-28">{item.imageIds?.[0] ? <MemberImage reportId={item.reportId} imageId={item.imageIds[0]} title={item.title} /> : <Package size={32} />}</div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2"><span className={`rounded-full px-2 py-1 text-[11px] font-semibold ${item.type === 'LOST' ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700'}`}>{reportTypeLabel(item.type)}</span><span className="rounded-full bg-primary-light px-2.5 py-1 text-[11px] font-semibold text-primary">{reportStatusLabel(item.status, item.type)}</span></div>
          <h3 className="mt-2 break-words text-base font-semibold"><Link to={path} className="hover:text-primary">{item.title}</Link></h3>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-text-secondary">{item.location && <span className="flex items-center gap-1"><MapPin size={14} />{item.location}</span>}<span className="flex items-center gap-1"><Clock3 size={14} />{new Date(item.createdAt).toLocaleDateString('vi-VN')}</span>{item.category && <span>{categoryLabels[item.category]}</span>}</div>
          {item.description && <p className="mt-2 line-clamp-2 break-words text-xs leading-relaxed text-text-secondary">{item.description}</p>}
        </div>
        <div className="flex shrink-0 items-start gap-2">
          {item.status === 'OPEN' && <Link to={path + '?edit=1'} title="Chỉnh sửa" aria-label={`Chỉnh sửa ${item.title}`} className="rounded-lg border border-border p-2 text-primary transition hover:bg-primary-light"><Pencil size={17} /></Link>}
          {item.status === 'OPEN' && <Link to={path + '?close=1'} title="Đóng bài đăng" aria-label={`Đóng ${item.title}`} className="rounded-lg border border-border p-2 text-primary transition hover:bg-primary-light"><CircleCheck size={17} /></Link>}
        </div>
      </div>
      {detail.isError && <div className="mt-3"><ErrorState error={detail.error} onRetry={() => void detail.refetch()} /></div>}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3"><Link to={path} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-semibold text-primary hover:bg-primary-light">Xem chi tiết<ArrowUpRight size={14} /></Link></div>
    </article>
  )
}
