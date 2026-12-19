import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, ShieldCheck, Package, MapPin, Send, LoaderCircle } from 'lucide-react'
import { useAuth } from '../../context/auth-context'
import { memberKey, useMemberDetail } from '../../hooks/useMember'
import { memberService, validateVerificationAnswers } from '../../services/memberService'
import type { VerificationAnswers } from '../../services/memberService'
import { toApiError, userErrorMessage } from '../../services/api/apiError'
import MemberImage from '../../components/common/MemberImage'
import { reportTypeLabel, reportStatusLabel } from '../../utils/displayLabels'
import LoadingState from '../../components/common/LoadingState'
import ErrorState from '../../components/common/ErrorState'

const fieldClass = 'mt-2 w-full rounded-lg border border-border bg-white px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/10'
const questions = [
  { key: 'hiddenDetail', label: 'Đặc điểm bí mật của vật phẩm', min: 5, max: 500, hint: 'VD: Vết xước bên trong vòng tay' },
  { key: 'lostLocation', label: 'Khu vực bạn làm mất vật phẩm', min: 2, max: 200, hint: 'VD: Thư viện' },
  { key: 'lostTime', label: 'Thời gian bạn làm mất vật phẩm', min: 2, max: 100, hint: 'VD: 19/12/2026 lúc 14:00' },
] as const

export default function ClaimFormPage() {
  const { id = '' } = useParams()
  const { user } = useAuth()
  const reportQuery = useMemberDetail(id)
  const report = reportQuery.data
  const cache = useQueryClient()
  const navigate = useNavigate()
  const [answers, setAnswers] = useState<VerificationAnswers>({ hiddenDetail: '', lostLocation: '', lostTime: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [uncertain, setUncertain] = useState(false)
  const locked = useRef(false)
  const allowed = !!report && !!user && !!report.ownerId && report.ownerId !== user.userId && report.type === 'FOUND' && report.status === 'OPEN'

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!allowed || locked.current || uncertain) return
    let validated: VerificationAnswers
    try { validated = validateVerificationAnswers(answers) }
    catch (exception) { setError(userErrorMessage(exception)); return }
    locked.current = true
    setBusy(true); setError('')
    try {
      const claim = await memberService.createClaim(id, validated)
      void cache.invalidateQueries({ queryKey: memberKey })
      navigate('/claims/' + encodeURIComponent(claim.claimId), { replace: true })
    } catch (exception) {
      const failure = toApiError(exception)
      if (failure.status === 409) {
        await cache.invalidateQueries({ queryKey: memberKey })
        setError('Yêu cầu có thể đã được gửi hoặc vật phẩm không còn nhận yêu cầu mới. Vui lòng kiểm tra mục Yêu cầu đã gửi.')
      } else {
        if (!failure.status || failure.status >= 500) setUncertain(true)
        setError(userErrorMessage(failure))
      }
    } finally { locked.current = false; setBusy(false) }
  }

  return <main className="bg-background"><div className="mx-auto max-w-3xl px-4 py-6 sm:px-6">
    <Link to={'/reports/' + encodeURIComponent(id)} className="inline-flex items-center gap-2 text-xs font-semibold text-primary hover:underline"><ArrowLeft size={16} />Quay lại chi tiết vật phẩm</Link>
    <section className="mt-4 flex items-start gap-3">
      <div className="rounded-xl bg-primary-light p-3 text-primary"><ShieldCheck size={26} /></div>
      <div><h1 className="text-2xl font-bold tracking-tight">Yêu cầu nhận lại đồ</h1><p className="mt-1 text-sm text-text-secondary">Cung cấp thông tin để xác minh quyền sở hữu vật phẩm.</p></div>
    </section>
    {reportQuery.isPending && <div className="mt-5"><LoadingState /></div>}
    {reportQuery.isError && <div className="mt-5"><ErrorState error={reportQuery.error} onRetry={() => void reportQuery.refetch()} /></div>}
    {report && <section className="mt-5 flex items-center gap-4 rounded-xl border border-border bg-white p-3">
      <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-primary-light text-primary">{report.imageIds?.[0] ? <MemberImage reportId={report.reportId} imageId={report.imageIds[0]} title={report.title} /> : <Package size={32} />}</div>
      <div className="min-w-0 flex-1"><span className="rounded-full bg-primary-light px-2 py-1 text-xs font-semibold text-primary">{reportTypeLabel(report.type)} · {reportStatusLabel(report.status, report.type)}</span><h2 className="mt-2 break-words font-semibold">{report.title}</h2><p className="mt-1 flex items-center gap-1 text-xs text-text-secondary"><MapPin size={13} />{report.location}</p></div>
    </section>}
    {report && !allowed && <p className="mt-5 rounded-xl border border-border bg-white p-4 text-sm text-text-secondary">Chỉ có thể gửi yêu cầu cho bài nhặt được đang mở của người dùng khác.</p>}
    {!allowed && error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    {allowed && <form onSubmit={submit} className="mt-5 space-y-5 rounded-xl border border-border bg-white p-4 sm:p-5">
      <div className="border-b border-border pb-3"><h2 className="text-base font-semibold">Thông tin xác minh</h2><p className="mt-1 text-xs text-text-secondary">Cung cấp đặc điểm chỉ chủ sở hữu biết. Chỉ những người có liên quan đến yêu cầu mới có thể xem thông tin này.</p></div>
      {questions.map(({ key, label, min, max, hint }, index) => <label key={key} className="block text-sm font-medium">{index + 1}. {label}<span className="ml-1 text-lost">*</span>
        {key === 'hiddenDetail' ? <textarea required rows={4} minLength={min} maxLength={max} value={answers[key]} disabled={busy || uncertain} onChange={e => setAnswers(old => ({ ...old, [key]: e.target.value }))} placeholder={hint} className={fieldClass} /> : <input required minLength={min} maxLength={max} value={answers[key]} disabled={busy || uncertain} onChange={e => setAnswers(old => ({ ...old, [key]: e.target.value }))} placeholder={hint} className={fieldClass} />}
        <span className="mt-1 block text-right text-xs text-text-muted">{answers[key].length}/{max}</span>
      </label>)}
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {uncertain && <p className="text-sm text-text-secondary">Chưa thể xác nhận yêu cầu đã được gửi. <Link to="/claims" className="font-semibold text-primary underline">Kiểm tra yêu cầu đã gửi</Link> trước khi tạo lại.</p>}
      <div className="flex justify-end gap-3 border-t border-border pt-4"><Link to={'/reports/' + encodeURIComponent(id)} className="rounded-lg border border-border px-5 py-2.5 text-sm">Hủy</Link><button disabled={busy || uncertain} className="flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark disabled:opacity-50">{busy ? <LoaderCircle size={17} className="animate-spin" /> : <Send size={17} />}Gửi yêu cầu</button></div>
    </form>}
  </div></main>
}
