import { useSyncExternalStore } from 'react'

import {
  Link,
  useParams,
} from 'react-router-dom'

import {
  MessageCircle,
  MessagesSquare,
  ShieldCheck,
  Lock,
} from 'lucide-react'

import { useAuth } from '../../context/auth-context'

import {
  getConversations,
  subscribeMessages,
  getMessageRevision,
} from '../../services/messageService'

import ConversationList from '../../components/messages/ConversationList'

import ChatPanel from '../../components/messages/ChatPanel'

export default function MessagesPage({ backendPending = false }: { backendPending?: boolean }) {

  const { user } = useAuth()

  const { id } = useParams<{ id: string }>()

  // Tự cập nhật khi có tin nhắn mới
  useSyncExternalStore(
    subscribeMessages,
    getMessageRevision
  )

  const userId = user?.userId || ''

  const conversations =
    backendPending ? [] : getConversations(userId)

  const selectedConversation = id
    ? conversations.find(
        (conversation) =>
          conversation.id === id
      )
    : conversations[0]

  const invalidConversation =
    !backendPending && !!id && !selectedConversation

  return (
    <main className="bg-background">

      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">

        {/* ================= HEADER ================= */}

        <section className="flex items-start gap-3">

          <div className="rounded-xl bg-primary-light p-3 text-primary">

            <MessagesSquare size={25} />

          </div>

          <div>

            <h1 className="text-2xl font-bold tracking-tight">
              Tin nhắn
            </h1>

            <p className="mt-1 text-sm text-text-secondary">
              Trao đổi thông tin để bàn giao
              và nhận lại vật phẩm.
            </p>

          </div>

        </section>

        {/* ================= SAFETY NOTICE ================= */}

        <div className="mt-4 flex items-start gap-2 rounded-lg border border-primary/10 bg-primary-light p-3">

          <ShieldCheck
            size={18}
            className="mt-0.5 shrink-0 text-primary"
          />

          <p className="text-xs leading-relaxed text-primary-dark">
            Chức năng nhắn tin chỉ được mở cho người
            nhặt và người gửi yêu cầu đã được chấp thuận.
            Nên lựa chọn địa điểm công cộng trong trường
            để bàn giao vật phẩm.
          </p>

        </div>

        {/* ================= CHAT LAYOUT ================= */}

        <div className="mt-4 grid items-start gap-4 lg:grid-cols-[300px_minmax(0,1fr)]">

          {/* Conversation list */}

          <ConversationList
            key={userId}
            conversations={conversations}
            selectedId={selectedConversation?.id}
            userId={userId}
            backendPending={backendPending}
          />

          {/* Chat panel */}

          {selectedConversation ? (

            <ChatPanel
              key={`${userId}:${selectedConversation.id}`}
              conversation={selectedConversation}
              userId={userId}
            />

          ) : (

            <section className="flex min-h-[440px] flex-col items-center justify-center rounded-xl border border-border bg-white p-6 text-center">

              <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-primary-light text-primary">

                {invalidConversation
                  ? <Lock size={30} />
                  : <MessageCircle size={30} />}

              </div>

              <h2 className="mt-4 text-lg font-semibold">

                {backendPending ? 'Tin nhắn chưa khả dụng' : invalidConversation
                  ? 'Không thể truy cập cuộc trò chuyện'
                  : 'Chưa có cuộc trò chuyện'}

              </h2>

              <p className="mt-2 max-w-sm text-sm leading-relaxed text-text-secondary">

                {backendPending ? 'Bạn có thể theo dõi yêu cầu nhận đồ trong thời gian tính năng nhắn tin chưa khả dụng.' : invalidConversation
                  ? 'Cuộc trò chuyện không tồn tại hoặc bạn không có quyền truy cập.'
                  : 'Sau khi yêu cầu nhận đồ được chấp thuận, bạn có thể bắt đầu trao đổi với người còn lại tại đây.'}

              </p>

              <Link
                to="/claims"
                className="mt-5 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-dark"
              >

                <ShieldCheck size={16} />

                Xem yêu cầu nhận đồ

              </Link>

            </section>

          )}

        </div>

        <p className="mt-4 text-center text-xs text-text-muted">
          {backendPending ? 'LostLink · Tin nhắn' : 'LostLink · Tin nhắn thử nghiệm'}
        </p>

      </div>

    </main>
  )
}
