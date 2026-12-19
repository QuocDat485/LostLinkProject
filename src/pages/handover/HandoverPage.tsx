import { useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Handshake, Package, MapPin, CircleCheck, Clock3, LoaderCircle, ShieldCheck } from 'lucide-react'
import { useAuth } from '../../context/auth-context'
import { memberKey, useMemberDetail } from '../../hooks/useMember'
import { useClaimDetail, useKnownHandover } from '../../hooks/useMemberClaims'
import { memberService } from '../../services/memberService'
import { handoverView } from '../../services/businessHandover'
import { toApiError, userErrorMessage } from '../../services/api/apiError'
import LoadingState from '../../components/common/LoadingState'
import ErrorState from '../../components/common/ErrorState'
import MemberImage from '../../components/common/MemberImage'

export default function HandoverPage() {
  // The URL contains a Claim ID. A Business Match ID must come from API data.
  const { id = '' } = useParams()
  const { user } = useAuth()
  const cache = useQueryClient()
  const claimQuery = useClaimDetail(id)
  const claim = claimQuery.data
  const claimAccessDenied = claimQuery.isError && [401, 403, 404].includes(toApiError(claimQuery.error).status ?? 0)
  const reportQuery = useMemberDetail(claimAccessDenied ? '' : claim?.reportId || '')
  const report = reportQuery.data
  const reportAccessDenied = reportQuery.isError && [401, 403, 404].includes(toApiError(reportQuery.error).status ?? 0)
  const handover = useKnownHandover(id, claim)
  const known = handover.known
  const state = known?.state
  const [accepted, setAccepted] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [uncertain, setUncertain] = useState(false)
  const locked = useRef(false)
  const view = handoverView(claim, reportAccessDenied ? undefined : report, user?.userId, known)
  const { isOwner, completed, progress } = view
  const canView = !!claim && !claimAccessDenied && (view.isOwner || view.isClaimant)
  const canConfirm = canView && view.canConfirm && !uncertain && !claimQuery.isError && !claimQuery.isFetching && (!isOwner || !reportQuery.isError && !reportQuery.isFetching)

  async function refreshAfterMutation() {
    // Invalidate the lists/activity, then explicitly read Claim and Report.
    // A successful confirm response does not carry the new Claim version.
    await cache.invalidateQueries({ queryKey: memberKey, refetchType: 'none' })
    const [freshClaim, freshReport] = await Promise.all([claimQuery.refetch(), reportQuery.refetch()])
    return { freshClaim, freshReport }
  }

  async function confirm() {
    if (!known || !claim || !canConfirm || !accepted || locked.current) return
    locked.current = true; setBusy(true); setError('')
    try {
      const result = await memberService.confirmHandover(known.matchId, claim.claimId, claim.reportId)
      handover.remember({ matchId: result.matchId, reportId: result.reportId, state: result })
      setAccepted(false); setUncertain(false)
      const { freshClaim, freshReport } = await refreshAfterMutation()
      if (freshClaim.isError || freshReport.isError) setError('Xác nhận đã được gửi. Vui lòng cập nhật tiến độ để xem kết quả mới nhất.')
    } catch (exception) {
      const failure = toApiError(exception)
      setAccepted(false)
      if (failure.status === 409 || !failure.status || failure.status >= 500) {
        setUncertain(true)
        const { freshClaim } = await refreshAfterMutation()
        if (freshClaim.isSuccess && freshClaim.data.matchId && freshClaim.data.handover) setUncertain(false)
        setError(failure.status === 409 ? 'Tiến độ bàn giao đã thay đổi. Vui lòng kiểm tra lại trước khi xác nhận.' : userErrorMessage(failure))
      } else setError(userErrorMessage(failure))
    } finally { locked.current = false; setBusy(false) }
  }

  return <main className="bg-background"><div className="mx-auto max-w-3xl px-4 py-6 sm:px-6">
    <Link to={'/claims/' + encodeURIComponent(id)} className="inline-flex items-center gap-2 text-xs font-semibold text-primary hover:underline"><ArrowLeft size={16} />Quay lại yêu cầu nhận đồ</Link>
    <section className="mt-4 flex items-start gap-3"><div className="rounded-xl bg-primary-light p-3 text-primary"><Handshake size={27} /></div><div><h1 className="text-2xl font-bold tracking-tight">Xác nhận bàn giao vật phẩm</h1><p className="mt-1 text-sm text-text-secondary">Cả hai bên cần xác nhận để hoàn tất quá trình nhận lại đồ.</p></div></section>
    {claimQuery.isPending && <div className="mt-5"><LoadingState /></div>}{claimQuery.isError && <div className="mt-5"><ErrorState error={claimQuery.error} onRetry={() => void claimQuery.refetch()} /></div>}
    {claim && !claimAccessDenied && !canView && reportQuery.isPending && <div className="mt-5"><LoadingState /></div>}
    {claim && !claimAccessDenied && !canView && !reportQuery.isPending && <p role="alert" className="mt-5 rounded-xl border border-border bg-white p-4 text-sm text-text-secondary">Chỉ người nhặt đồ và người nhận đồ mới có thể xem thông tin bàn giao.</p>}
    {claim && canView && <>
      <section className="mt-5 flex items-center gap-4 rounded-xl border border-border bg-white p-4"><div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-primary-light text-primary">{report?.imageIds?.[0] ? <MemberImage reportId={report.reportId} imageId={report.imageIds[0]} title={report.title} /> : <Package size={32} />}</div><div className="min-w-0 flex-1"><h2 className="break-words font-semibold">{report?.title || 'Vật phẩm'}</h2>{report?.location && <p className="mt-2 flex items-center gap-1 text-xs text-text-secondary"><MapPin size={13} />{report.location}</p>}<Link to={'/reports/' + encodeURIComponent(claim.reportId)} className="mt-2 inline-block text-xs font-semibold text-primary hover:underline">Xem chi tiết vật phẩm</Link></div></section>
      {reportQuery.isError && <div className="mt-3"><ErrorState error={reportQuery.error} onRetry={() => void reportQuery.refetch()} /></div>}
      <section className="mt-4 space-y-4 rounded-xl border border-border bg-white p-4 sm:p-5">
        <div className="flex items-center justify-between"><h2 className="font-semibold">Tiến độ bàn giao</h2><span className="font-bold text-primary">{progress === undefined ? '—' : `${progress}%`}</span></div>
        <div className="h-2 overflow-hidden rounded-full bg-background"><div className="h-full rounded-full bg-primary" style={{ width: `${progress || 0}%` }} /></div>
        <div className="grid gap-3 sm:grid-cols-2">{([['Người nhặt đồ', state?.ownerConfirmed], ['Người nhận đồ', state?.claimantConfirmed]] as const).map(([label, confirmed]) => <div key={label} className="rounded-lg border border-border p-4"><div className="flex items-center gap-2 text-sm font-semibold">{confirmed ? <CircleCheck className="text-emerald-600" size={19} /> : <Clock3 className="text-primary" size={19} />}{label}</div><p className="mt-2 text-sm text-text-secondary">{confirmed === undefined ? 'Đang chờ cập nhật' : confirmed ? 'Đã xác nhận' : 'Chưa xác nhận'}</p></div>)}</div>
        {completed && <p role="status" className="rounded-lg bg-emerald-50 p-4 text-sm font-semibold text-emerald-700">Bàn giao vật phẩm thành công. Cả hai bên đã xác nhận.</p>}
        {!known && <p className="rounded-lg bg-amber-50 p-4 text-sm text-amber-800">{['ACCEPTED', 'COMPLETED'].includes(claim.status) ? 'Chưa thể xem tiến độ bàn giao lúc này. Vui lòng thử lại sau.' : 'Yêu cầu nhận đồ chưa được chấp thuận để bàn giao.'}</p>}
        {known && claim.status === 'COMPLETED' && !completed && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">Yêu cầu nhận đồ đã hoàn tất. Vui lòng cập nhật để xem xác nhận của hai bên.</p>}
        {known && !state && <p className="rounded-lg bg-primary-light p-3 text-sm text-primary-dark">Đang chờ cập nhật xác nhận của hai bên.</p>}
        {uncertain && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">Chưa thể xác nhận kết quả bàn giao. Vui lòng cập nhật tiến độ trước khi thử lại.</p>}
        {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        {canConfirm && <><label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={accepted} disabled={busy} onChange={event => setAccepted(event.target.checked)} className="mt-1 accent-primary" />Tôi xác nhận đã {isOwner ? 'bàn giao' : 'nhận lại'} vật phẩm thực tế.</label><button disabled={!accepted || busy || claimQuery.isFetching} onClick={() => void confirm()} className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{busy ? <LoaderCircle size={18} className="animate-spin" /> : <ShieldCheck size={18} />}Xác nhận bàn giao</button></>}
        <button type="button" disabled={busy || claimQuery.isFetching} onClick={async () => { setAccepted(false); const { freshClaim, freshReport } = await refreshAfterMutation(); if (freshClaim.isSuccess && freshClaim.data.matchId && freshClaim.data.handover) { setUncertain(false); if (freshReport.isSuccess) setError('') } }} className="text-sm font-semibold text-primary hover:underline">Cập nhật tiến độ</button>
      </section>
    </>}
  </div></main>
}
