import {
  getMyClaims,
  getReceivedClaims,
  getClaimById,
  getHandoverStatus,
} from './claimService'

import {
  getReportById,
} from './reportService'

import type {
  Conversation,
  Message,
  SendMessageInput,
} from '../types/message'

import type { Claim } from '../types/claim'

let messages: Message[] = []

const listeners = new Set<() => void>()

let revision = 0

const MAX_MESSAGE_LENGTH = 1000

// ================= SUBSCRIPTION =================

function emitChange() {
  revision += 1

  listeners.forEach((listener) => listener())
}

export function subscribeMessages(
  listener: () => void
) {
  listeners.add(listener)

  return () => {
    listeners.delete(listener)
  }
}

export function getMessageRevision() {
  return revision
}

// ================= CREATE CONVERSATION VIEW =================

function toConversation(
  claim: Claim
): Conversation | undefined {
  if (
    claim.status !== 'APPROVED' ||
    !claim.ownerId ||
    claim.ownerId === claim.claimantId
  ) {
    return undefined
  }

  const report = getReportById(
    claim.reportId
  )

  if (
    !report ||
    report.type !== 'FOUND' ||
    report.ownerId !== claim.ownerId
  ) {
    return undefined
  }

  const conversationMessages =
    messages.filter(
      (message) =>
        message.conversationId === claim.id
    )

  const lastMessage =
    conversationMessages[
      conversationMessages.length - 1
    ]

  return {
    id: claim.id,

    claimId: claim.id,

    reportId: report.id,

    reportTitle: report.title,

    reportImageUrl: report.imageUrl,

    finderId: claim.ownerId,

    claimantId: claim.claimantId,

    createdAt: claim.createdAt,

    isCompleted:
      report.status === 'COMPLETED' ||
      getHandoverStatus(claim) === 'COMPLETED',

    lastMessage,
  }
}

// ================= GET CONVERSATIONS =================

export function getConversations(
  userId: string
): Conversation[] {
  if (!userId) return []

  const received = getReceivedClaims(userId)

  const sent = getMyClaims(userId)

  const uniqueClaims = new Map<string, Claim>()

  for (const claim of [...received, ...sent]) {
    uniqueClaims.set(claim.id, claim)
  }

  const conversations: Conversation[] = []

  uniqueClaims.forEach((claim) => {
    const conversation = toConversation(claim)

    if (conversation) {
      conversations.push(conversation)
    }
  })

  return conversations.sort((a, b) => {
    const timeA =
      a.lastMessage?.createdAt || a.createdAt

    const timeB =
      b.lastMessage?.createdAt || b.createdAt

    return timeB.localeCompare(timeA)
  })
}

// ================= GET CONVERSATION =================

export function getConversationById(
  conversationId: string,
  userId: string
): Conversation | undefined {
  if (!userId) return undefined

  const claim = getClaimById(
    conversationId,
    userId
  )

  if (!claim) return undefined

  return toConversation(claim)
}

// ================= GET MESSAGES =================

export function getMessages(
  conversationId: string,
  userId: string
): Message[] {
  const conversation =
    getConversationById(
      conversationId,
      userId
    )

  if (!conversation) return []

  return messages.filter(
    (message) =>
      message.conversationId === conversationId
  )
}

// ================= SEND MESSAGE =================

export function sendMessage(
  input: SendMessageInput
): Message {
  if (
    import.meta.env.VITE_USE_MOCK !== 'true'
  ) {
    throw new Error(
      'API nhắn tin chưa được tích hợp.'
    )
  }

  const conversation =
    getConversationById(
      input.conversationId,
      input.senderId
    )

  if (!conversation) {
    throw new Error(
      'Bạn không có quyền tham gia cuộc trò chuyện.'
    )
  }

  if (conversation.isCompleted) {
    throw new Error(
      'Cuộc trò chuyện đã kết thúc sau khi bàn giao.'
    )
  }

  const content = input.content.trim()

  if (!content) {
    throw new Error(
      'Nội dung tin nhắn không được để trống.'
    )
  }

  if (content.length > MAX_MESSAGE_LENGTH) {
    throw new Error(
      'Tin nhắn không được vượt quá 1000 ký tự.'
    )
  }

  const newMessage: Message = {
    id: crypto.randomUUID(),

    conversationId: conversation.id,

    senderId: input.senderId,

    content,

    createdAt: new Date().toISOString(),
  }

  messages = [
    ...messages,
    newMessage,
  ]

  emitChange()

  return newMessage
}
