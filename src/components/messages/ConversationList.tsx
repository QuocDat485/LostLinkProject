import { useState } from 'react'
import { Link } from 'react-router-dom'

import {
  Search,
  Package,
  MessageCircle,
  Lock,
} from 'lucide-react'

import { matchesSearch } from '../../utils/search'

import type {
  Conversation,
} from '../../types/message'

interface ConversationListProps {
  conversations: Conversation[]
  selectedId?: string
  userId: string
  backendPending?: boolean
}

function formatTime(value: string) {
  return new Date(value).toLocaleTimeString(
    'vi-VN',
    {
      hour: '2-digit',
      minute: '2-digit',
    }
  )
}

export default function ConversationList({
  conversations,
  selectedId,
  userId,
  backendPending = false,
}: ConversationListProps) {
  const [query, setQuery] = useState('')

  const filteredConversations =
    conversations.filter(
      (conversation) =>
        !query.trim() ||
        matchesSearch(query, [
          conversation.reportTitle,
        ])
    )

  return (
    <aside className="flex min-w-0 flex-col rounded-xl border border-border bg-white">

      {/* Header */}

      <div className="border-b border-border p-3">

        <h2 className="text-sm font-semibold">
          Cuộc trò chuyện
        </h2>

        <p className="mt-1 text-xs text-text-secondary">
          {backendPending ? 'Chưa khả dụng' : `${conversations.length} cuộc trò chuyện`}
        </p>

        <div className="mt-3 flex items-center gap-2 rounded-lg border border-border bg-background px-3">

          <Search
            size={16}
            className="shrink-0 text-primary"
          />

          <input
            type="search"
            disabled={backendPending}
            value={query}
            aria-label="Tìm cuộc trò chuyện"
            onChange={(e) =>
              setQuery(e.target.value)
            }
            placeholder="Tìm vật phẩm..."
            className="min-w-0 flex-1 bg-transparent py-2.5 text-xs outline-none"
          />

        </div>

      </div>

      {/* Conversation list */}

      <div className="max-h-[540px] space-y-2 overflow-y-auto p-2">

        {filteredConversations.map(
          (conversation) => {

            const active =
              selectedId === conversation.id

            const lastMessage =
              conversation.lastMessage

            const otherRole =
              conversation.finderId === userId
                ? 'Người nhận đồ'
                : 'Người nhặt đồ'

            const preview =
              conversation.isCompleted
                ? 'Đã hoàn tất bàn giao'
                : lastMessage
                  ? (
                      lastMessage.senderId === userId
                        ? 'Bạn: '
                        : ''
                    ) + lastMessage.content
                  : 'Bắt đầu cuộc trò chuyện'

            return (
              <Link
                key={conversation.id}
                to={`/messages/${conversation.id}`}
                aria-current={
                  active ? 'page' : undefined
                }
                className={`flex items-center gap-3 rounded-lg border p-2.5 transition ${
                  active
                    ? 'border-primary/30 bg-primary-light'
                    : 'border-transparent hover:bg-background'
                }`}
              >

                {/* Report image */}

                <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-background text-primary">

                  {conversation.reportImageUrl ? (

                    <img
                      src={conversation.reportImageUrl}
                      alt={conversation.reportTitle}
                      className="h-full w-full object-contain"
                    />

                  ) : (

                    <Package size={22} />

                  )}

                </div>

                {/* Information */}

                <div className="min-w-0 flex-1">

                  <div className="flex items-center gap-2">

                    <p className="min-w-0 flex-1 truncate text-sm font-semibold">
                      {conversation.reportTitle}
                    </p>

                    {lastMessage && (

                      <span className="shrink-0 text-[10px] text-text-muted">
                        {formatTime(
                          lastMessage.createdAt
                        )}
                      </span>

                    )}

                  </div>

                  <p className="mt-0.5 text-[11px] font-medium text-primary">
                    {otherRole}
                  </p>

                  <p className="mt-1 flex items-center gap-1 text-xs text-text-secondary">

                    {conversation.isCompleted && (
                      <Lock size={11} />
                    )}

                    <span className="truncate">
                      {preview}
                    </span>

                  </p>

                </div>

              </Link>
            )
          }
        )}

        {/* Empty state */}

        {filteredConversations.length === 0 && (

          <div className="px-3 py-8 text-center">

            <MessageCircle
              size={28}
              className="mx-auto text-text-muted"
            />

            <p className="mt-3 text-sm font-medium">

              {backendPending ? 'Chưa thể xem cuộc trò chuyện' : conversations.length === 0
                ? 'Chưa có cuộc trò chuyện'
                : 'Không tìm thấy kết quả'}

            </p>

            <p className="mt-1 text-xs leading-relaxed text-text-secondary">
              Cuộc trò chuyện được mở khi yêu cầu
              nhận đồ được chấp thuận.
            </p>

          </div>

        )}

      </div>

    </aside>
  )
}
