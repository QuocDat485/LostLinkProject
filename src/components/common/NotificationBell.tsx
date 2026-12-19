import { useSyncExternalStore } from 'react'

import {
  Link,
} from 'react-router-dom'

import { Bell } from 'lucide-react'

import { useAuth } from '../../context/auth-context'

import {
  subscribeHistory,
  historySnapshot,
} from '../../services/notificationService'

export default function NotificationBell() {
  const { user, isAuthenticated, isAdmin } = useAuth()
  const userId = isAuthenticated && !isAdmin ? user?.userId : undefined
  const { unreadCount } = useSyncExternalStore(
    subscribeHistory,
    () => historySnapshot(userId ?? '')
  )

  if (!userId) return null

  return (
    <Link
      to="/notifications"
      aria-label={`Đề xuất mới: ${unreadCount}. Xem thông báo và hoạt động`}
      title="Thông báo và hoạt động"
      className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-white text-primary transition hover:bg-primary-light"
    >

      <Bell size={19} />

      {unreadCount > 0 && (
        <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-white bg-red-500 px-1 text-[10px] font-bold text-white">

          {unreadCount > 99
            ? '99+'
            : unreadCount}

        </span>
      )}

    </Link>
  )
}
