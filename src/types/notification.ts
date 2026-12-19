export type NotificationType =
  | 'MATCH_FOUND'
  | 'MATCH_UPDATED'
  | 'CLAIM_RECEIVED'
  | 'CLAIM_APPROVED'
  | 'CLAIM_REJECTED'
  | 'HANDOVER_CONFIRMED'
  | 'HANDOVER_COMPLETED'

export interface Notification {
  id: string
  recipientId: string
  type: NotificationType
  title: string
  message: string
  link: string
  createdAt?: string
  isRead: boolean
  readAt?: string | null
}

export interface NotificationPage {
  notifications: Notification[]
  unreadCount: number
  nextCursor: string | null
}
