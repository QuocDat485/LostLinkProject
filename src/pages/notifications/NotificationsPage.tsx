import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  Bell, BellOff, CheckCheck, CircleCheck, CircleX, Handshake,
  LoaderCircle, RefreshCw, ShieldCheck, Sparkles,
} from 'lucide-react'
import { useAuth } from '../../context/auth-context'
import { getHistory, historySnapshot, notificationPath, subscribeHistory } from '../../services/notificationService'
import type { Notification } from '../../types/notification'
import MemberActivityPage from '../profile/MemberActivityPage'
import { notificationText } from '../../utils/displayLabels'

const icons = {
  MATCH_FOUND: Sparkles,
  MATCH_UPDATED: Sparkles,
  CLAIM_RECEIVED: ShieldCheck,
  CLAIM_APPROVED: CircleCheck,
  CLAIM_REJECTED: CircleX,
  HANDOVER_CONFIRMED: Handshake,
  HANDOVER_COMPLETED: CircleCheck,
}

const notificationTitles: Record<string, string> = {
  MATCH_FOUND: 'Vật phẩm có khả năng trùng khớp',
  MATCH_UPDATED: 'Có vật phẩm mới được đề xuất',
  CLAIM_RECEIVED: 'Bạn nhận được yêu cầu nhận đồ',
  CLAIM_APPROVED: 'Yêu cầu nhận đồ đã được chấp thuận',
  CLAIM_REJECTED: 'Yêu cầu nhận đồ đã bị từ chối',
  HANDOVER_CONFIRMED: 'Có xác nhận bàn giao mới',
  HANDOVER_COMPLETED: 'Bàn giao vật phẩm thành công',
}

function formatTime(value?: string) {
  const time = Date.parse(value ?? '')
  return Number.isFinite(time) ? new Date(time).toLocaleString('vi-VN') : ''
}

function Feed({ userId }: { userId: string }) {
  const navigate = useNavigate()
  const [unread, setUnread] = useState(false)
  const history = getHistory(userId)
  const { notifications, unreadCount, loading, error, nextCursor } = useSyncExternalStore(
    subscribeHistory, () => historySnapshot(userId)
  )
  const items = notifications.filter(item => !unread || !item.isRead)
  const mounted = useRef(false)
  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])

  async function open(item: Notification) {
    if (!history || !await history.read(item.id)) return
    if (!mounted.current || history !== getHistory(userId)) return
    const path = item.type === 'MATCH_UPDATED' || item.type === 'MATCH_FOUND'
      ? '/matches'
      : notificationPath(item.link)
    if (path) void navigate(path)
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-6 sm:px-6">
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-primary-light p-5">
        <div className="flex items-center gap-3">
          <Bell className="text-primary" />
          <div>
            <h1 className="text-2xl font-bold">Đề xuất từ AI</h1>
            <p aria-live="polite" className="text-sm text-primary">{unreadCount} chưa đọc</p>
          </div>
        </div>
        <button disabled={loading || !unreadCount} onClick={() => void history?.readAll()}
          className="flex items-center gap-2 rounded-lg bg-white px-3 py-2 text-sm font-semibold text-primary disabled:opacity-50">
          <CheckCheck size={17} /> Đánh dấu tất cả đã đọc
        </button>
      </header>

      <div className="my-4 flex items-center gap-2">
        {['Tất cả', 'Chưa đọc'].map((label, index) => (
          <button key={label} aria-pressed={unread === Boolean(index)} onClick={() => setUnread(Boolean(index))}
            className="rounded-lg border border-border bg-white px-4 py-2 text-sm font-medium aria-pressed:bg-primary aria-pressed:text-white">
            {label}
          </button>
        ))}
        <button aria-label="Làm mới thông báo" disabled={loading} onClick={() => void history?.refresh()}
          className="ml-auto rounded-lg border border-border bg-white p-2 text-primary">
          <RefreshCw size={18} />
        </button>
      </div>

      {error && (
        <div role="alert" className="mb-4 flex flex-wrap justify-between gap-2 rounded-xl bg-red-50 p-4 text-sm text-red-700">
          {error}
          <button onClick={() => void history?.retry()} className="font-bold underline">Thử lại</button>
        </div>
      )}
      <ul className="space-y-3">
        {items.map(item => {
          const Icon = Object.hasOwn(icons, item.type) ? icons[item.type] : Bell
          return (
            <li key={item.id}>
              <button disabled={loading} onClick={() => void open(item)}
                className={`flex w-full items-start gap-3 rounded-xl border p-4 text-left transition hover:border-primary ${item.isRead ? 'border-border bg-white' : 'border-primary/20 bg-primary-light/50'}`}>
                <Icon className="mt-1 shrink-0 text-primary" size={21} />
                <span className="min-w-0 flex-1 break-words">
                  <span className="block text-sm font-semibold">{notificationText(item.title, notificationTitles[item.type] || 'Thông báo mới')}</span>
                  <span className="my-1 block text-sm leading-relaxed text-text-secondary">{notificationText(item.message, item.type === 'MATCH_FOUND' || item.type === 'MATCH_UPDATED' ? 'Vui lòng xem các vật phẩm được đề xuất và kiểm tra thông tin.' : 'Vui lòng xem chi tiết để theo dõi thông tin mới nhất.')}</span>
                  <span className="flex flex-wrap gap-3 text-xs text-text-secondary">
                    {formatTime(item.createdAt)}
                    <span className={item.isRead ? '' : 'font-semibold text-primary'}>
                      {item.isRead ? 'Đã đọc' : 'Chưa đọc'}
                    </span>
                  </span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      {loading && (
        <div role="status" className="flex justify-center gap-2 py-6 text-sm text-primary">
          <LoaderCircle size={18} className="animate-spin" /> Đang cập nhật thông báo…
        </div>
      )}
      {!loading && !error && !items.length && (
        <div className="rounded-xl border border-dashed border-border bg-white p-8 text-center text-sm">
          <BellOff className="mx-auto mb-3 text-primary" />
          {!unread ? 'Chưa có thông báo' : nextCursor
            ? 'Chưa tìm thấy thông báo chưa đọc.'
            : 'Bạn đã đọc tất cả thông báo.'}
        </div>
      )}
      {nextCursor && (
        <button disabled={loading} onClick={() => void history?.more()}
          className="mx-auto mt-5 block rounded-lg bg-primary px-5 py-2 text-sm font-semibold text-white disabled:opacity-50">
          Tải thêm
        </button>
      )}
    </main>
  )
}

export default function NotificationsPage({ showMemberActivity = false }: { showMemberActivity?: boolean }) {
  const { user, isAdmin } = useAuth()
  const [params, setParams] = useSearchParams()
  const activity = params.get('tab') === 'activity'

  function selectActivity(value: boolean) {
    const next = new URLSearchParams(params)
    if (value) next.set('tab', 'activity')
    else next.delete('tab')
    setParams(next, { replace: true })
  }

  if (!user || isAdmin) return null
  return (
    <>
      {showMemberActivity && (
        <div className="mx-auto flex max-w-4xl flex-wrap gap-2 px-4 pt-4 sm:px-6">
          {['Đề xuất từ AI', 'Nhận đồ và hoạt động'].map((label, index) => (
            <button key={label} aria-pressed={activity === Boolean(index)} onClick={() => selectActivity(Boolean(index))}
              className="rounded-lg px-3 py-2 text-sm font-semibold text-text-secondary aria-pressed:bg-primary-light aria-pressed:text-primary">
              {label}
            </button>
          ))}
        </div>
      )}
      {showMemberActivity && activity ? <MemberActivityPage /> : <Feed key={user.userId} userId={user.userId} />}
    </>
  )
}
