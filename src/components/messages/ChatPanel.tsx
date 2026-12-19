import { userErrorMessage } from '../../services/api/apiError'
import {
  useEffect,
  useRef,
  useState,
} from 'react'

import type { FormEvent } from 'react'

import { Link } from 'react-router-dom'

import {
  Package,
  ShieldCheck,
  Handshake,
  Send,
  MessageCircle,
  Lock,
  CircleAlert,
  ExternalLink,
} from 'lucide-react'

import {
  getMessages,
  sendMessage,
} from '../../services/messageService'

import type {
  Conversation,
} from '../../types/message'

interface ChatPanelProps {
  conversation: Conversation
  userId: string
}

const MAX_MESSAGE_LENGTH = 1000

function formatTime(value: string) {
  return new Date(value).toLocaleString(
    'vi-VN',
    {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }
  )
}

export default function ChatPanel({
  conversation,
  userId,
}: ChatPanelProps) {

  const [content, setContent] =
    useState('')

  const [error, setError] =
    useState('')

  const messagesRef =
    useRef<HTMLDivElement>(null)

  const messages = getMessages(
    conversation.id,
    userId
  )

  const otherRole =
    conversation.finderId === userId
      ? 'Người nhận lại đồ'
      : 'Người nhặt được đồ'

  const canSend =
    !conversation.isCompleted &&
    content.trim().length > 0 &&
    content.length <= MAX_MESSAGE_LENGTH

  // ================= AUTO SCROLL =================

  useEffect(() => {
    const container = messagesRef.current

    if (container) {
      container.scrollTop =
        container.scrollHeight
    }
  }, [messages.length, conversation.id])

  // ================= SEND MESSAGE =================

  function handleSend(
    e: FormEvent<HTMLFormElement>
  ) {
    e.preventDefault()

    if (!canSend) return

    setError('')

    try {
      sendMessage({
        conversationId: conversation.id,
        senderId: userId,
        content: content.trim(),
      })

      setContent('')

    } catch (err) {
      setError(
        userErrorMessage(err, 'Không thể gửi tin nhắn.')
      )
    }
  }

  return (
    <section className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-border bg-white">

      {/* ================= CHAT HEADER ================= */}

      <div className="border-b border-border p-3 sm:p-4">

        <div className="flex flex-wrap items-center gap-3">

          <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-primary-light text-primary">

            {conversation.reportImageUrl ? (

              <img
                src={conversation.reportImageUrl}
                alt={conversation.reportTitle}
                className="h-full w-full object-contain"
              />

            ) : (

              <Package size={23} />

            )}

          </div>

          <div className="min-w-0 flex-1">

            <Link
              to={`/reports/${conversation.reportId}`}
              className="flex items-center gap-1.5 text-sm font-semibold hover:text-primary"
            >

              <span className="truncate">
                {conversation.reportTitle}
              </span>

              <ExternalLink
                size={12}
                className="shrink-0"
              />

            </Link>

            <p className="mt-1 text-xs text-text-secondary">
              {otherRole}
            </p>

          </div>

          <Link
            to={`/handover/${conversation.claimId}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-primary/20 bg-primary-light px-3 py-2 text-xs font-semibold text-primary transition hover:bg-primary/15"
          >

            <Handshake size={16} />

            {conversation.isCompleted
              ? 'Xem bàn giao'
              : 'Bàn giao'}

          </Link>

        </div>

        {/* Claim approved notice */}

        <div className="mt-3 flex items-center gap-2 rounded-lg bg-primary-light p-2.5 text-xs text-primary-dark">

          <ShieldCheck
            size={16}
            className="shrink-0"
          />

          {conversation.isCompleted
            ? 'Vật phẩm đã hoàn tất bàn giao.'
            : 'Yêu cầu nhận đồ đã được chấp thuận.'}

        </div>

      </div>

      {/* ================= MESSAGE LIST ================= */}

      <div
        ref={messagesRef}
        role="log"
        aria-label="Nội dung cuộc trò chuyện"
        className="flex h-[380px] flex-col gap-4 overflow-y-auto bg-background/50 p-3 sm:h-[440px] sm:p-4"
      >

        {/* Empty chat */}

        {messages.length === 0 && (

          <div className="flex flex-1 flex-col items-center justify-center text-center">

            <div className="rounded-xl bg-primary-light p-4 text-primary">

              <MessageCircle size={30} />

            </div>

            <h3 className="mt-3 text-sm font-semibold">
              Bắt đầu cuộc trò chuyện
            </h3>

            <p className="mt-2 max-w-xs text-xs leading-relaxed text-text-secondary">
              Hai bên có thể trao đổi về địa điểm
              và thời gian bàn giao vật phẩm.
            </p>

          </div>

        )}

        {/* Message bubbles */}

        {messages.map((message) => {

          const isOwn =
            message.senderId === userId

          return (
            <div
              key={message.id}
              className={`flex ${
                isOwn
                  ? 'justify-end'
                  : 'justify-start'
              }`}
            >

              <div className="max-w-[85%] sm:max-w-[75%]">

                {!isOwn && (

                  <p className="mb-1 text-[11px] font-medium text-text-secondary">
                    {otherRole}
                  </p>

                )}

                <div className={`whitespace-pre-wrap break-words rounded-xl px-3 py-2.5 text-sm leading-relaxed ${
                  isOwn
                    ? 'rounded-br-sm bg-primary text-white'
                    : 'rounded-bl-sm border border-border bg-white text-text-primary'
                }`}>

                  {message.content}

                </div>

                <p className={`mt-1 text-[10px] text-text-muted ${
                  isOwn
                    ? 'text-right'
                    : 'text-left'
                }`}>

                  {formatTime(message.createdAt)}

                </p>

              </div>

            </div>
          )
        })}

      </div>

      {/* ================= ERROR ================= */}

      {error && (

        <div
          role="alert"
          className="flex items-center gap-2 border-t border-red-100 bg-red-50 p-3 text-xs text-red-700"
        >

          <CircleAlert
            size={16}
            className="shrink-0"
          />

          {error}

        </div>

      )}

      {/* ================= MESSAGE INPUT ================= */}

      {conversation.isCompleted ? (

        <div className="flex items-center justify-center gap-2 border-t border-border bg-background p-4 text-xs text-text-secondary">

          <Lock size={16} />

          Cuộc trò chuyện đã kết thúc.
          Bạn vẫn có thể xem lịch sử tin nhắn.

        </div>

      ) : (

        <form
          onSubmit={handleSend}
          className="border-t border-border p-3"
        >

          <div className="flex items-end gap-2">

            <textarea
              rows={2}
              maxLength={MAX_MESSAGE_LENGTH}
              value={content}
              onChange={(e) => {
                setContent(e.target.value)
                setError('')
              }}
              aria-label="Nội dung tin nhắn"
              placeholder="Nhập tin nhắn..."
              className="max-h-28 min-w-0 flex-1 resize-y rounded-lg border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
            />

            <button
              type="submit"
              disabled={!canSend}
              aria-label="Gửi tin nhắn"
              title="Gửi tin nhắn"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary text-white transition hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-40"
            >

              <Send size={19} />

            </button>

          </div>

          <div className="mt-2 flex flex-wrap justify-between gap-2 text-[11px] text-text-muted">

            <span>
              Không chia sẻ mật khẩu hoặc thông tin nhạy cảm.
            </span>

            <span>
              {content.length}/{MAX_MESSAGE_LENGTH}
            </span>

          </div>

        </form>

      )}

    </section>
  )
}
