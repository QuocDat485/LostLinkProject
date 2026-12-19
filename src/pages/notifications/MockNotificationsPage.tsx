import {
  useState,
  useSyncExternalStore,
} from 'react'

import { Link } from 'react-router-dom'

import {
  Bell,
  BellRing,
  Sparkles,
  ShieldCheck,
  CircleCheck,
  CircleX,
  Handshake,
  CheckCheck,
  ChevronRight,
  Check,
} from 'lucide-react'

import { useAuth } from '../../context/auth-context'

import {
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  subscribeNotifications,
  getNotificationRevision,
} from '../../services/demoNotificationService'

const notificationConfig = {
  MATCH_FOUND: {
    icon: Sparkles,
    color: 'bg-purple-50 text-purple-700',
  },

  MATCH_UPDATED: {
    icon: Sparkles,
    color: 'bg-purple-50 text-purple-700',
  },

  CLAIM_RECEIVED: {
    icon: ShieldCheck,
    color: 'bg-blue-50 text-blue-700',
  },

  CLAIM_APPROVED: {
    icon: CircleCheck,
    color: 'bg-emerald-50 text-emerald-700',
  },

  CLAIM_REJECTED: {
    icon: CircleX,
    color: 'bg-red-50 text-red-700',
  },

  HANDOVER_CONFIRMED: {
    icon: Handshake,
    color: 'bg-amber-50 text-amber-700',
  },

  HANDOVER_COMPLETED: {
    icon: CircleCheck,
    color: 'bg-primary-light text-primary',
  },
}

function formatDateTime(value?: string) {
  if (!value) return 'Thời gian chưa cập nhật'

  return new Date(value).toLocaleString('vi-VN')
}

type NotificationFilter = 'ALL' | 'UNREAD'

export default function NotificationsPage() {
  const { user } = useAuth()

  const [filter, setFilter] =
    useState<NotificationFilter>('ALL')

  useSyncExternalStore(
    subscribeNotifications,
    getNotificationRevision
  )

  const userId = user?.userId || ''

  const notifications =
    getNotifications(userId, false)

  const unreadCount =
    notifications.filter(item => !item.isRead).length

  const filteredNotifications =
    notifications.filter(
      (item) =>
        filter === 'ALL' || !item.isRead
    )

  return (
    <main className="bg-background">

      <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6">

        {/* ================= HEADER ================= */}

        <section className="flex flex-wrap items-start justify-between gap-4">

          <div className="flex items-start gap-3">

            <div className="rounded-xl bg-primary-light p-3 text-primary">
              <BellRing size={24} />
            </div>

            <div>

              <h1 className="text-2xl font-bold tracking-tight">
                Thông báo
              </h1>

              <p className="mt-1 text-sm text-text-secondary">
                Theo dõi hoạt động liên quan
                đến vật phẩm của bạn.
              </p>

            </div>

          </div>

          <button
            type="button"
            disabled={unreadCount === 0}
            onClick={() =>
              markAllNotificationsRead(userId, false)
            }
            className="inline-flex items-center gap-2 rounded-lg border border-border bg-white px-3 py-2 text-xs font-semibold text-primary transition hover:bg-primary-light disabled:cursor-not-allowed disabled:opacity-50"
          >

            <CheckCheck size={16} />

            Đánh dấu tất cả đã đọc

          </button>

        </section>

        {/* ================= FILTERS ================= */}

        <div className="mt-5 flex flex-wrap items-center gap-2">

          <button
            type="button"
            aria-pressed={filter === 'ALL'}
            onClick={() => setFilter('ALL')}
            className={`rounded-lg px-4 py-2 text-sm font-medium ${
              filter === 'ALL'
                ? 'bg-primary text-white'
                : 'border border-border bg-white text-text-secondary'
            }`}
          >
            Tất cả ({notifications.length})
          </button>

          <button
            type="button"
            aria-pressed={filter === 'UNREAD'}
            onClick={() => setFilter('UNREAD')}
            className={`rounded-lg px-4 py-2 text-sm font-medium ${
              filter === 'UNREAD'
                ? 'bg-primary text-white'
                : 'border border-border bg-white text-text-secondary'
            }`}
          >
            Chưa đọc ({unreadCount})
          </button>

        </div>

        {/* ================= NOTIFICATIONS ================= */}

        {filteredNotifications.length > 0 ? (

          <section className="mt-4 space-y-2">

            {filteredNotifications.map((item) => {

              const config =
                notificationConfig[item.type]

              const Icon = config.icon

              return (
                <article
                  key={item.id}
                  className={`flex items-start gap-3 rounded-xl border p-3 transition sm:p-4 ${
                    item.isRead
                      ? 'border-border bg-white'
                      : 'border-primary/20 bg-primary-light/50'
                  }`}
                >

                  {/* Notification icon */}

                  <div className={`shrink-0 rounded-lg p-3 ${config.color}`}>
                    <Icon size={21} />
                  </div>

                  {/* Notification content */}

                  <Link
                    to={item.link}
                    onClick={() =>
                      markNotificationRead(
                        item.id,
                        userId
                      )
                    }
                    className="min-w-0 flex-1"
                  >

                    <h2 className="break-words text-sm font-semibold transition hover:text-primary">
                      {item.title}
                    </h2>

                    <p className="mt-1 break-words text-sm leading-relaxed text-text-secondary">
                      {item.message}
                    </p>

                    <p className="mt-2 text-xs text-text-muted">
                      {formatDateTime(item.createdAt)}
                    </p>

                    <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-primary">
                      Xem chi tiết
                      <ChevronRight size={13} />
                    </span>

                  </Link>

                  {/* Mark as read */}

                  {!item.isRead && (

                    <button
                      type="button"
                      aria-label="Đánh dấu đã đọc"
                      title="Đánh dấu đã đọc"
                      onClick={() =>
                        markNotificationRead(
                          item.id,
                          userId
                        )
                      }
                      className="shrink-0 rounded-lg p-2 text-primary transition hover:bg-white"
                    >
                      <Check size={17} />
                    </button>

                  )}

                </article>
              )
            })}

          </section>

        ) : (

          /* ================= EMPTY STATE ================= */

          <section className="mt-5 rounded-xl border border-dashed border-border bg-white p-8 text-center">

            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-primary-light text-primary">
              <Bell size={27} />
            </div>

            <h2 className="mt-4 text-lg font-semibold">

              {filter === 'UNREAD'
                ? 'Bạn đã đọc tất cả thông báo'
                : 'Chưa có thông báo'}

            </h2>

            <p className="mt-2 text-sm text-text-secondary">
              Các cập nhật về vật phẩm và
              yêu cầu nhận đồ sẽ xuất hiện tại đây.
            </p>

            {filter === 'UNREAD' && (

              <button
                type="button"
                onClick={() => setFilter('ALL')}
                className="mt-4 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white"
              >
                Xem tất cả thông báo
              </button>

            )}

          </section>

        )}

        <p className="mt-5 text-center text-xs text-text-muted">
          LostLink · Thông báo thử nghiệm
        </p>

      </div>
    </main>
  )
}
