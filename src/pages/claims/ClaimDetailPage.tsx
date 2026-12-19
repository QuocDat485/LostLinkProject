import { useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, ShieldCheck, Package, MapPin, Handshake, CircleCheck, X, LoaderCircle } from 'lucide-react'
import { useAuth } from '../../context/auth-context'
import { memberKey, useMemberDetail } from '../../hooks/useMember'
import { claimDetailKey, useClaimDetail, useKnownHandover } from '../../hooks/useMemberClaims'
import { claimStatusLabels, memberService } from '../../services/memberService'
import type { ClaimAction } from '../../services/memberService'
import { toApiError, userErrorMessage } from '../../services/api/apiError'
import LoadingState from '../../components/common/LoadingState'
import ErrorState from '../../components/common/ErrorState'
import MemberImage from '../../components/common/MemberImage'

const actionLabels: Record<ClaimAction, string> = { accept: 'Chấp nhận yêu cầu', reject: 'Từ chối yêu cầu', cancel: 'Hủy yêu cầu' }

export default function ClaimDetailPage() {
  const { claimId = '' } = useParams()
  const { user } = useAuth()
  const cache = useQueryClient()
  const query = useClaimDetail(claimId)
  const claim = query.data
  const reportQuery = useMemberDetail(claim?.reportId || '')
  const report = reportQuery.data
  const handover = useKnownHandover(claimId, claim)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [selectedAction, setSelectedAction] = useState<ClaimAction | null>(null)
  const locked = useRef(false)
  const isOwner = !!user && report?.ownerId === user.userId
  const isClaimant = !!user && claim?.claimantId === user.userId
  const canReview = isOwner && claim?.status === 'PENDING'
  const canCancel = isClaimant && !!claim && (claim.status === 'PENDING' || (claim.status === 'ACCEPTED' && !handover.known?.state?.ownerConfirmed && !handover.known?.state?.claimantConfirmed))

  async function perform(action: ClaimAction) {
    if (!claim || locked.current || (action === 'cancel' ? !canCancel : !canReview)) return
    locked.current = true; setBusy(true); setError(''); setSuccess('')
    try {
      const result = await memberService.actOnClaim(claim.claimId, action, claim.version)
      if (result.reportId !== claim.reportId) throw new Error('Chưa thể cập nhật yêu cầu của vật phẩm này. Vui lòng thử lại.')
      if (action === 'accept' && result.matchId) handover.remember({ matchId: result.matchId, reportId: result.reportId })
      if (action === 'cancel') handover.forget()
      cache.setQueryData(claimDetailKey(claim.claimId), { ...claim, ...result, ...(action === 'cancel' ? { matchId: undefined, handover: undefined } : {}) })
      setSuccess(({ accept: 'Bạn đã chấp nhận yêu cầu nhận đồ.', reject: 'Bạn đã từ chối yêu cầu nhận đồ.', cancel: 'Bạn đã hủy yêu cầu nhận đồ.' })[action])
      setSelectedAction(null)
      await cache.invalidateQueries({ queryKey: memberKey })
    } catch (exception) {
      const failure = toApiError(exception)
      setSelectedAction(null)
      if (failure.status === 409) {
        await cache.invalidateQueries({ queryKey: memberKey })
        setError('Yêu cầu đã thay đổi. Vui lòng kiểm tra trạng thái mới trước khi tiếp tục.')
      } else {
        setError(userErrorMessage(failure))
        if (!failure.status || failure.status >= 500) await cache.invalidateQueries({ queryKey: memberKey })
      }
    } finally { locked.current = false; setBusy(false) }
  }

  return <main className="bg-background"><div className="mx-auto max-w-3xl px-4 py-6 sm:px-6">
    <Link to={isOwner ? '/claims?tab=received' : '/claims?tab=sent'} className="inline-flex items-center gap-2 text-xs font-semibold text-primary hover:underline"><ArrowLeft size={16} />Quay lại yêu cầu nhận đồ</Link>
    <section className="mt-4 flex items-start gap-3"><div className="rounded-xl bg-primary-light p-3 text-primary"><ShieldCheck size={26} /></div><div><h1 className="text-2xl font-bold tracking-tight">Chi tiết yêu cầu nhận đồ</h1><p className="mt-1 text-sm text-text-secondary">Thông tin xác minh và trạng thái xét duyệt.</p></div></section>
    {query.isPending && <div className="mt-5"><LoadingState /></div>}{query.isError && <div className="mt-5"><ErrorState error={query.error} onRetry={() => void query.refetch()} /></div>}
    {claim && !query.isError && <>
      <section className="mt-5 flex items-center gap-4 rounded-xl border border-border bg-white p-4"><div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-primary-light text-primary">{report?.imageIds?.[0] ? <MemberImage reportId={report.reportId} imageId={report.imageIds[0]} title={report.title} /> : <Package size={32} />}</div><div className="min-w-0 flex-1"><span className="rounded-full bg-primary-light px-2 py-1 text-xs font-semibold text-primary">{claimStatusLabels[claim.status]}</span><h2 className="mt-2 break-words font-semibold">{report?.title || 'Vật phẩm'}</h2>{report?.location && <p className="mt-1 flex items-center gap-1 text-xs text-text-secondary"><MapPin size={13} />{report.location}</p>}<Link to={'/reports/' + encodeURIComponent(claim.reportId)} className="mt-1 inline-block text-xs font-semibold text-primary hover:underline">Xem bài đăng</Link></div></section>
      {reportQuery.isError && <div className="mt-3"><ErrorState error={reportQuery.error} onRetry={() => void reportQuery.refetch()} /></div>}
      <section className="mt-4 space-y-4 rounded-xl border border-border bg-white p-5"><div className="border-b border-border pb-3"><h2 className="font-semibold">Thông tin xác minh</h2><p className="mt-1 break-all text-xs text-text-secondary">Mã yêu cầu: {claim.claimId}</p><p className="mt-1 text-xs text-text-secondary">Đã gửi {new Date(claim.createdAt).toLocaleString('vi-VN')}</p></div>
        {([['Đặc điểm bí mật', claim.verificationAnswers.hiddenDetail], ['Khu vực mất', claim.verificationAnswers.lostLocation], ['Thời gian mất', claim.verificationAnswers.lostTime]] as const).map(([label, value]) => <div key={label}><h3 className="text-sm font-medium">{label}</h3><p className="mt-2 whitespace-pre-wrap break-words rounded-lg border border-border bg-background p-3 text-sm text-text-secondary">{value}</p></div>)}
        <div className="rounded-lg bg-primary-light p-3 text-xs text-primary-dark">Chỉ xác nhận quyền sở hữu khi đối chiếu thông tin một cách đầy đủ.</div>
        {success && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">{success}</p>}{error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        {selectedAction && <div className="rounded-lg border border-border bg-background p-3 text-sm"><p>Xác nhận {actionLabels[selectedAction].toLowerCase()}?</p><div className="mt-3 flex justify-end gap-2"><button disabled={busy} type="button" onClick={() => setSelectedAction(null)} className="rounded-lg border border-border bg-white px-3 py-2 text-sm">Quay lại</button><button disabled={busy} onClick={() => void perform(selectedAction)} className="flex items-center gap-1 rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy && <LoaderCircle size={15} className="animate-spin" />}Xác nhận</button></div></div>}
        {!selectedAction && canReview && <div className="grid grid-cols-2 gap-3"><button disabled={busy || query.isFetching} onClick={() => setSelectedAction('reject')} className="flex items-center justify-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm font-semibold text-red-700 disabled:opacity-50"><X size={17} />Từ chối</button><button disabled={busy || query.isFetching} onClick={() => setSelectedAction('accept')} className="flex items-center justify-center gap-2 rounded-lg bg-primary px-3 py-2.5 text-sm font-semibold text-white disabled:opacity-50"><CircleCheck size={17} />Chấp nhận</button></div>}
        {!selectedAction && canCancel && <><button disabled={busy || query.isFetching} onClick={() => setSelectedAction('cancel')} className="w-full rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700 disabled:opacity-50">Hủy yêu cầu</button>{claim.status === 'ACCEPTED' && <p className="text-xs text-text-secondary">Bạn chỉ có thể hủy yêu cầu khi cả hai bên chưa xác nhận bàn giao.</p>}</>}
        {(isOwner || isClaimant) && ['ACCEPTED', 'COMPLETED'].includes(claim.status) && <Link to={'/handover/' + encodeURIComponent(claim.claimId)} className="flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark"><Handshake size={18} />Xem bàn giao</Link>}
        <button type="button" disabled={busy || query.isFetching} onClick={() => void query.refetch()} className="text-sm font-semibold text-primary hover:underline">Cập nhật trạng thái</button>
      </section>
    </>}
  </div></main>
}
