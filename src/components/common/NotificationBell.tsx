import { useSyncExternalStore } from 'react'

import {
  Link,
  useLocation,
} from 'react-router-dom'

import { Bell } from 'lucide-react'

import { useAuth } from '../../context/auth-context'

import {
  getUnreadCount,
  subscribeNotifications,
  getNotificationRevision,
} from '../../services/notificationService'

export default function NotificationBell() {
  const { user } = useAuth()

  // Cập nhật khi chuyển trang
  useLocation()

  // Cập nhật khi thông báo thay đổi
  useSyncExternalStore(
    subscribeNotifications,
    getNotificationRevision
  )

  const unreadCount = user
    ? getUnreadCount(user.userId)
    : 0

  if (!user) return null

  return (
    <Link
      to="/notifications"
      aria-label={`Thông báo, ${unreadCount} chưa đọc`}
      title="Thông báo"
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
