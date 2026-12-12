export interface Message {
  id: string
  conversationId: string
  senderId: string
  content: string
  createdAt: string
}

export interface Conversation {
  id: string
  claimId: string
  reportId: string

  reportTitle: string
  reportImageUrl?: string

  finderId: string
  claimantId: string

  createdAt: string

  isCompleted: boolean

  lastMessage?: Message
}

export interface SendMessageInput {
  conversationId: string
  senderId: string
  content: string
}
