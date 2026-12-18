import { getMyMatches } from './matchingService'

import type {
  Notification,
  NotificationType,
} from '../types/notification'

interface CreateNotificationInput {
  recipientId?: string
  type: NotificationType
  title: string
  message: string
  link: string
}

let notifications: Notification[] = []

const readNotifications = new Set<string>()

const listeners = new Set<() => void>()

let revision = 0

function emitChange() {
  revision += 1

  listeners.forEach((listener) => listener())
}

// ================= SUBSCRIPTION =================

export function subscribeNotifications(
  listener: () => void
) {
  listeners.add(listener)

  return () => {
    listeners.delete(listener)
  }
}

export function getNotificationRevision() {
  return revision
}

// ================= CREATE NOTIFICATION =================

export function pushNotification(
  input: CreateNotificationInput
) {
  if (!input.recipientId) return

  const notification: Notification = {
    id: crypto.randomUUID(),
    recipientId: input.recipientId,
    type: input.type,
    title: input.title,
    message: input.message,
    link: input.link,
    createdAt: new Date().toISOString(),
    isRead: false,
  }

  notifications = [
    notification,
    ...notifications,
  ]

  emitChange()
}

// ================= MATCH NOTIFICATIONS =================

function getMatchNotifications(
  userId: string
): Notification[] {
  return getMyMatches(userId).map((match) => ({
    id: `match:${match.id}`,
    recipientId: userId,
    type: 'MATCH_FOUND',

    title: 'Có vật phẩm có thể liên quan',

    message:
      `"${match.matchedReport.title}" ` +
      `có thể liên quan đến bài đăng ` +
      `"${match.sourceReport.title}" của bạn.`,

    link: '/matches',

    createdAt:
      match.matchedReport.createdAt ||
      match.sourceReport.createdAt,

    isRead: false,
  }))
}

// ================= GET NOTIFICATIONS =================

function getReadKey(
  userId: string,
  notificationId: string
) {
  return `${userId}:${notificationId}`
}

export function getNotifications(
  userId: string,
  includeMatches = true
): Notification[] {
  if (!userId) return []

  const personalNotifications =
    notifications.filter(
      (item) => item.recipientId === userId
    )

  const matchNotifications =
    includeMatches ? getMatchNotifications(userId) : []

  return [
    ...personalNotifications,
    ...matchNotifications,
  ]
    .map((item) => ({
      ...item,

      isRead:
        item.isRead ||
        readNotifications.has(
          getReadKey(userId, item.id)
        ),
    }))
    .sort((a, b) =>
      (b.createdAt || '').localeCompare(
        a.createdAt || ''
      )
    )
}

// ================= UNREAD COUNT =================

export function getUnreadCount(
  userId: string
): number {
  return getNotifications(userId).filter(
    (item) => !item.isRead
  ).length
}

// ================= MARK AS READ =================

export function markNotificationRead(
  notificationId: string,
  userId: string
) {
  const notification =
    getNotifications(userId, notificationId.startsWith('match:')).find(
      (item) => item.id === notificationId
    )

  if (!notification || notification.isRead) {
    return
  }

  readNotifications.add(
    getReadKey(userId, notificationId)
  )

  emitChange()
}

// ================= MARK ALL AS READ =================

export function markAllNotificationsRead(
  userId: string,
  includeMatches = true
) {
  if (!userId) return

  getNotifications(userId, includeMatches).forEach((item) => {
    readNotifications.add(
      getReadKey(userId, item.id)
    )
  })

  emitChange()
}

export function refreshNotifications() {
  emitChange()
}
