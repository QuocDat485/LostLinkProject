import { useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { CircleCheck, LoaderCircle } from 'lucide-react'
import { useAuth } from '../../context/auth-context'
import { memberKey } from '../../hooks/useMember'
import { memberService } from '../../services/memberService'
import type { CloseReason, MemberReport } from '../../services/memberService'
import { toApiError, userErrorMessage } from '../../services/api/apiError'

const reasons: Record<CloseReason, string> = { NO_LONGER_NEEDED: 'Không còn nhu cầu', FOUND_ELSEWHERE: 'Đã tìm thấy ở nơi khác', DUPLICATE: 'Bài đăng trùng lặp' }

export default function CloseReportAction({ report, initiallyOpen = false }: { report: MemberReport; initiallyOpen?: boolean }) {
  const { user } = useAuth()
  const cache = useQueryClient()
  const [open, setOpen] = useState(initiallyOpen)
  const [reason, setReason] = useState<CloseReason | ''>('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const locked = useRef(false)
  if (!user || report.ownerId !== user.userId) return null
  if (report.status !== 'OPEN') return error ? <p role="alert" className="text-sm text-red-700">{error}</p> : null

  async function close() {
    if (!reason || !report.version || locked.current) return
    locked.current = true; setBusy(true); setError('')
    try {
      await memberService.close(report.reportId, report.version, reason)
      setOpen(false)
      await cache.invalidateQueries({ queryKey: memberKey })
    } catch (exception) {
      const failure = toApiError(exception)
      if (failure.status === 409) {
        await cache.invalidateQueries({ queryKey: memberKey })
        setError('Bài đăng đã thay đổi. Vui lòng kiểm tra trạng thái mới trước khi đóng bài.')
      } else {
        setError(userErrorMessage(failure))
        if (!failure.status || failure.status >= 500) await cache.invalidateQueries({ queryKey: memberKey })
      }
    } finally { locked.current = false; setBusy(false) }
  }

  return <div className="space-y-2">
    <button type="button" disabled={busy} onClick={() => setOpen(value => !value)} className="flex w-full items-center justify-center gap-2 rounded-lg border border-border px-4 py-2.5 text-sm font-semibold text-primary hover:bg-primary-light disabled:opacity-50"><CircleCheck size={17} />Đóng bài đăng</button>
    {open && <div className="space-y-3 rounded-lg border border-border bg-background p-3">
      <label className="block text-sm font-medium">Lý do đóng bài<select value={reason} disabled={busy} onChange={event => setReason(event.target.value as CloseReason | '')} className="mt-2 w-full rounded-lg border border-border bg-white p-2.5 text-sm"><option value="">Chọn lý do</option>{Object.entries(reasons).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <div className="flex justify-end gap-2"><button type="button" disabled={busy} onClick={() => setOpen(false)} className="rounded-lg border border-border bg-white px-3 py-2 text-xs font-medium">Hủy</button><button type="button" disabled={!reason || !report.version || busy} onClick={() => void close()} className="flex items-center gap-1 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">{busy && <LoaderCircle size={15} className="animate-spin" />}Xác nhận đóng</button></div>
    </div>}
  </div>
}
