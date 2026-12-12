
import { useState } from 'react'
import { Link } from 'react-router-dom'

import {
  ShieldCheck,
  Inbox,
  Send,
  Clock3,
  CircleCheck,
  CircleX,
  Package,
  ChevronRight,
  MessageCircle,
  Handshake,
  Lock,
  CircleAlert,
  ExternalLink,
} from 'lucide-react'

import { useAuth } from '../../context/auth-context'

import {
  getMyClaims,
  getReceivedClaims,
  getHandoverStatus,
  reviewClaim,
} from '../../services/claimService'

import {
  getReportById,
} from '../../services/reportService'

import ClaimStatusBadge from '../../components/common/ClaimStatusBadge'

import ClaimEvidence from '../../components/common/ClaimEvidence'

import type {
  ClaimStatus,
} from '../../types/claim'

type ClaimTab = 'received' | 'sent'

type StatusFilter = ClaimStatus | 'ALL'

const statusFilters = [
  { value: 'ALL', label: 'Tất cả' },
  { value: 'PENDING', label: 'Chờ xét duyệt' },
  { value: 'APPROVED', label: 'Đã chấp thuận' },
  { value: 'REJECTED', label: 'Đã từ chối' },
] as const

function formatDateTime(value: string) {
  return new Date(value).toLocaleString('vi-VN')
}

function formatDate(value?: string) {
  if (!value) return 'Không cung cấp'

  return new Date(
    `${value}T00:00:00`
  ).toLocaleDateString('vi-VN')
}

export default function ClaimReviewPage() {
  const { user } = useAuth()

  const [tab, setTab] =
    useState<ClaimTab>('received')

  const [statusFilter, setStatusFilter] =
    useState<StatusFilter>('ALL')

  const [selectedId, setSelectedId] =
    useState<string | null>(null)

  const [rejectingId, setRejectingId] =
    useState<string | null>(null)

  const [rejectionReason, setRejectionReason] =
    useState('')

  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Dùng để cập nhật UI sau khi thay đổi mock data
  const [, refresh] = useState(0)

  const ownerId = user?.userId || ''

  // ================= GET DATA =================

  const receivedClaims = getReceivedClaims(ownerId)

  const sentClaims = getMyClaims(ownerId)

  const currentClaims =
    tab === 'received'
      ? receivedClaims
      : sentClaims

  const filteredClaims = currentClaims.filter(
    (claim) =>
      statusFilter === 'ALL' ||
      claim.status === statusFilter
  )

  const selectedClaim =
    filteredClaims.find(
      (claim) => claim.id === selectedId
    ) || filteredClaims[0]

  const selectedReport = selectedClaim
    ? getReportById(selectedClaim.reportId)
    : undefined

  const pendingCount = currentClaims.filter(
    (claim) => claim.status === 'PENDING'
  ).length

  const approvedCount = currentClaims.filter(
    (claim) => claim.status === 'APPROVED'
  ).length

  const rejectedCount = currentClaims.filter(
    (claim) => claim.status === 'REJECTED'
  ).length

  const canReview =
    tab === 'received' &&
    selectedClaim?.status === 'PENDING' &&
    selectedClaim.ownerId === ownerId

  // ================= ACTIONS =================

  function resetReviewState() {
    setRejectingId(null)
    setRejectionReason('')
    setError('')
    setSuccess('')
  }

  function changeTab(newTab: ClaimTab) {
    setTab(newTab)
    setSelectedId(null)
    setStatusFilter('ALL')
    resetReviewState()
  }

  function selectClaim(id: string) {
    setSelectedId(id)
    resetReviewState()
  }

  function changeStatusFilter(
    value: StatusFilter
  ) {
    setStatusFilter(value)
    setSelectedId(null)
    resetReviewState()
  }

  function handleReview(
    decision: 'APPROVED' | 'REJECTED'
  ) {
    if (!selectedClaim || !user || !canReview) {
      return
    }

    setError('')
    setSuccess('')

    if (
      decision === 'REJECTED' &&
      !rejectionReason.trim()
    ) {
      setError('Vui lòng nhập lý do từ chối.')
      return
    }

    if (decision === 'APPROVED') {
      const confirmed = window.confirm(
        'Bạn có chắc chắn muốn chấp thuận yêu cầu này? Các yêu cầu đang chờ khác của cùng vật phẩm sẽ bị từ chối.'
      )

      if (!confirmed) return
    }

    try {
      reviewClaim(
        selectedClaim.id,
        user.userId,
        decision,
        rejectionReason
      )

      setRejectingId(null)
      setRejectionReason('')

      setSuccess(
        decision === 'APPROVED'
          ? 'Đã chấp thuận yêu cầu nhận đồ.'
          : 'Đã từ chối yêu cầu nhận đồ.'
      )

      refresh((value) => value + 1)

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Không thể xét duyệt yêu cầu.'
      )
    }
  }

  // ================= STATISTICS =================

  const statistics = [
    {
      label: 'Chờ xét duyệt',
      value: pendingCount,
      icon: Clock3,
      color: 'bg-amber-50 text-amber-700',
    },
    {
      label: 'Đã chấp thuận',
      value: approvedCount,
      icon: CircleCheck,
      color: 'bg-emerald-50 text-emerald-700',
    },
    {
      label: 'Đã từ chối',
      value: rejectedCount,
      icon: CircleX,
      color: 'bg-red-50 text-red-700',
    },
  ]

  // ================= VERIFICATION ANSWERS =================

  const answers = selectedClaim
    ? [
        {
          title: '1. Đặc điểm vật phẩm',
          value: selectedClaim.itemFeatures,
        },
        {
          title: '2. Đặc điểm nhận dạng riêng',
          value: selectedClaim.uniqueFeatures,
        },
        {
          title: '3. Thời gian mất vật phẩm',
          value: [
            formatDate(selectedClaim.lostDate),
            selectedClaim.estimatedTime,
          ].filter(Boolean).join(' · '),
        },
        {
          title: '4. Khu vực nhìn thấy lần cuối',
          value: selectedClaim.lastSeenLocation,
        },
        {
          title: '5. Hoàn cảnh phát hiện mất đồ',
          value:
            selectedClaim.circumstances ||
            'Không cung cấp',
        },
      ]
    : []

  return (
    <main className="bg-background">

      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">

        {/* ================= HEADER ================= */}

        <section className="flex items-start gap-3">

          <div className="rounded-xl bg-primary-light p-3 text-primary">
            <ShieldCheck size={26} />
          </div>

          <div>

            <h1 className="text-2xl font-bold tracking-tight">
              Quản lý yêu cầu nhận đồ
            </h1>

            <p className="mt-1 text-sm text-text-secondary">
              Theo dõi và xét duyệt yêu cầu
              xác minh quyền sở hữu.
            </p>

          </div>

        </section>

        {/* ================= TABS ================= */}

        <div className="mt-5 flex flex-wrap gap-1 rounded-xl border border-border bg-white p-1.5">

          <button
            type="button"
            aria-pressed={tab === 'received'}
            onClick={() => changeTab('received')}
            className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold transition ${
              tab === 'received'
                ? 'bg-primary text-white'
                : 'text-text-secondary hover:bg-primary-light'
            }`}
          >

            <Inbox size={17} />

            Yêu cầu nhận được

            <span className="rounded-full bg-black/5 px-2 py-0.5 text-xs">
              {receivedClaims.length}
            </span>

          </button>

          <button
            type="button"
            aria-pressed={tab === 'sent'}
            onClick={() => changeTab('sent')}
            className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold transition ${
              tab === 'sent'
                ? 'bg-primary text-white'
                : 'text-text-secondary hover:bg-primary-light'
            }`}
          >

            <Send size={16} />

            Yêu cầu đã gửi

            <span className="rounded-full bg-black/5 px-2 py-0.5 text-xs">
              {sentClaims.length}
            </span>

          </button>

        </div>

        {/* ================= STATISTICS ================= */}

        <section className="mt-4 grid grid-cols-3 gap-2 sm:gap-3">

          {statistics.map((item) => {

            const Icon = item.icon

            return (
              <div
                key={item.label}
                className="rounded-xl border border-border bg-white p-3 sm:p-4"
              >

                <div className="flex flex-wrap items-center gap-2">

                  <div className={`rounded-lg p-2 ${item.color}`}>
                    <Icon size={17} />
                  </div>

                  <span className="text-xs text-text-secondary">
                    {item.label}
                  </span>

                </div>

                <p className="mt-2 text-2xl font-bold">
                  {item.value}
                </p>

              </div>
            )
          })}

        </section>

        {/* ================= STATUS FILTER ================= */}

        <div className="mt-5 flex flex-wrap items-center gap-2">

          {statusFilters.map((item) => (

            <button
              key={item.value}
              type="button"
              aria-pressed={statusFilter === item.value}
              onClick={() =>
                changeStatusFilter(item.value)
              }
              className={`rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                statusFilter === item.value
                  ? 'border-primary bg-primary-light text-primary'
                  : 'border-border bg-white text-text-secondary hover:bg-background'
              }`}
            >
              {item.label}
            </button>

          ))}

        </div>

        {/* ================= MESSAGES ================= */}

        {success && (
          <div
            role="status"
            className="mt-4 flex items-center gap-2 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700"
          >
            <CircleCheck size={17} />
            {success}
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-center gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700"
          >
            <CircleAlert size={17} />
            {error}
          </div>
        )}

        {/* ================= MAIN CONTENT ================= */}

        {filteredClaims.length === 0 ? (

          <section className="mt-5 rounded-xl border border-dashed border-border bg-white p-8 text-center">

            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-primary-light text-primary">
              <Inbox size={28} />
            </div>

            <h2 className="mt-4 text-lg font-semibold">
              Chưa có yêu cầu phù hợp
            </h2>

            <p className="mt-2 text-sm text-text-secondary">

              {tab === 'received'
                ? 'Các yêu cầu nhận vật phẩm của bạn sẽ xuất hiện tại đây.'
                : 'Các yêu cầu nhận đồ bạn đã gửi sẽ xuất hiện tại đây.'}

            </p>

            <Link
              to={tab === 'received' ? '/reports/create?type=FOUND' : '/found'}
              className="mt-4 inline-flex rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark"
            >

              {tab === 'received'
                ? 'Đăng bài nhặt được đồ'
                : 'Khám phá vật phẩm'}

            </Link>

          </section>

        ) : (

          <div className="mt-5 grid items-start gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">

            {/* ================= CLAIM LIST ================= */}

            <section className="rounded-xl border border-border bg-white p-3">

              <h2 className="px-1 pb-3 text-sm font-semibold">
                Danh sách yêu cầu
              </h2>

              <div className="space-y-2">

                {filteredClaims.map((claim) => {

                  const report = getReportById(
                    claim.reportId
                  )

                  const active =
                    selectedClaim?.id === claim.id

                  return (
                    <button
                      key={claim.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() =>
                        selectClaim(claim.id)
                      }
                      className={`flex w-full items-center gap-3 rounded-lg border p-3 text-left transition ${
                        active
                          ? 'border-primary bg-primary-light'
                          : 'border-border hover:bg-background'
                      }`}
                    >

                      <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-background text-primary">

                        {report?.imageUrl ? (

                          <img
                            src={report.imageUrl}
                            alt={report.title}
                            className="h-full w-full object-contain"
                          />

                        ) : (

                          <Package size={23} />

                        )}

                      </div>

                      <div className="min-w-0 flex-1">

                        <p className="truncate text-sm font-semibold">
                          {report?.title || 'Vật phẩm'}
                        </p>

                        <div className="mt-1">

                          <ClaimStatusBadge
                            status={claim.status}
                          />

                        </div>

                        <p className="mt-1 text-[11px] text-text-secondary">
                          {formatDateTime(claim.createdAt)}
                        </p>

                      </div>

                      <ChevronRight
                        size={16}
                        className="shrink-0 text-text-muted"
                      />

                    </button>
                  )
                })}

              </div>

            </section>

            {/* ================= CLAIM DETAIL ================= */}

            {selectedClaim && (

              <section className="min-w-0 space-y-4 rounded-xl border border-border bg-white p-4 sm:p-5">

                <div className="flex flex-wrap items-center justify-between gap-3">

                  <h2 className="text-base font-semibold">
                    Chi tiết yêu cầu
                  </h2>

                  <ClaimStatusBadge
                    status={selectedClaim.status}
                  />

                </div>

                {/* Report information */}

                <div className="rounded-lg border border-border bg-background p-3">

                  <p className="text-xs text-text-secondary">
                    Vật phẩm
                  </p>

                  <Link
                    to={`/reports/${selectedClaim.reportId}`}
                    className="mt-1 flex items-center gap-2 text-sm font-semibold text-primary hover:underline"
                  >

                    {selectedReport?.title || 'Xem vật phẩm'}

                    <ExternalLink size={13} />

                  </Link>

                  <p className="mt-3 text-xs text-text-secondary">
                    Mã yêu cầu
                  </p>

                  <p className="mt-1 break-all text-xs font-medium">
                    {selectedClaim.id}
                  </p>

                  <p className="mt-3 text-xs text-text-secondary">
                    Mã người gửi
                  </p>

                  <p className="mt-1 break-all text-xs font-medium">
                    {selectedClaim.claimantId}
                  </p>

                  <p className="mt-3 text-xs text-text-secondary">
                    Thời gian gửi yêu cầu
                  </p>

                  <p className="mt-1 text-xs font-medium">
                    {formatDateTime(selectedClaim.createdAt)}
                  </p>

                </div>

                {/* Verification answers */}

                <h3 className="border-b border-border pb-3 text-sm font-semibold">
                  Thông tin xác minh quyền sở hữu
                </h3>

                {answers.map((answer) => (

                  <div key={answer.title}>

                    <h4 className="text-sm font-medium">
                      {answer.title}
                    </h4>

                    <p className="mt-2 whitespace-pre-wrap break-words rounded-lg border border-border bg-background p-3 text-sm leading-relaxed text-text-secondary">

                      {answer.value}

                    </p>

                  </div>

                ))}

                {/* Evidence */}

                <div>

                  <h4 className="mb-2 text-sm font-medium">
                    6. Hình ảnh và bằng chứng sở hữu
                  </h4>

                  <ClaimEvidence
                    file={selectedClaim.evidence}
                  />

                </div>

                {/* Declaration */}

                <div className="flex items-start gap-2 rounded-lg bg-primary-light p-3">

                  <Lock
                    size={16}
                    className="mt-0.5 shrink-0 text-primary"
                  />

                  <p className="text-xs leading-relaxed text-primary-dark">

                    {selectedClaim.acceptedDeclaration
                      ? 'Người gửi đã xác nhận thông tin khai báo là trung thực.'
                      : 'Người gửi chưa xác nhận cam kết.'}

                  </p>

                </div>

                {/* ================= REVIEW ACTIONS ================= */}

                {canReview && (

                  <div className="space-y-3 border-t border-border pt-4">

                    {rejectingId === selectedClaim.id && (

                      <div className="rounded-lg border border-red-100 bg-red-50 p-3">

                        <label className="block text-sm font-medium text-red-800">

                          Lý do từ chối *

                          <textarea
                            rows={3}
                            maxLength={500}
                            value={rejectionReason}
                            onChange={(e) =>
                              setRejectionReason(e.target.value)
                            }
                            placeholder="VD: Đặc điểm nhận dạng không trùng khớp..."
                            className="mt-2 w-full resize-y rounded-lg border border-red-200 bg-white p-3 text-sm text-text-primary outline-none focus:border-red-400"
                          />

                        </label>

                        <div className="mt-2 flex justify-end gap-2">

                          <button
                            type="button"
                            onClick={resetReviewState}
                            className="rounded-lg border border-border bg-white px-3 py-2 text-xs font-medium"
                          >
                            Hủy
                          </button>

                          <button
                            type="button"
                            disabled={!rejectionReason.trim()}
                            onClick={() =>
                              handleReview('REJECTED')
                            }
                            className="rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            Xác nhận từ chối
                          </button>

                        </div>

                      </div>

                    )}

                    {rejectingId !== selectedClaim.id && (

                      <div className="grid grid-cols-2 gap-3">

                        <button
                          type="button"
                          onClick={() =>
                            setRejectingId(selectedClaim.id)
                          }
                          className="flex items-center justify-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-100"
                        >

                          <CircleX size={17} />

                          Từ chối

                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            handleReview('APPROVED')
                          }
                          className="flex items-center justify-center gap-2 rounded-lg bg-primary px-3 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark"
                        >

                          <CircleCheck size={17} />

                          Chấp thuận

                        </button>

                      </div>

                    )}

                  </div>

                )}

                {/* ================= WAITING STATE ================= */}

                {tab === 'sent' &&
                  selectedClaim.status === 'PENDING' && (

                    <div className="flex items-start gap-2 rounded-lg bg-amber-50 p-3 text-amber-800">

                      <Clock3
                        size={19}
                        className="shrink-0"
                      />

                      <p className="text-xs leading-relaxed">
                        Yêu cầu đang chờ người nhặt
                        xét duyệt. Bạn chưa thể liên
                        hệ để bàn giao vật phẩm.
                      </p>

                    </div>

                  )}

                {/* ================= APPROVED STATE ================= */}

{selectedClaim.status === 'APPROVED' && (

  <div className="rounded-lg border border-primary/20 bg-primary-light p-4">

    <div className="flex items-center gap-2 text-primary-dark">

      <CircleCheck size={20} />

      <h3 className="text-sm font-semibold">

        {getHandoverStatus(selectedClaim) === 'COMPLETED'
          ? 'Vật phẩm đã được bàn giao'
          : 'Yêu cầu đã được chấp thuận'}

      </h3>

    </div>

    <p className="mt-2 text-xs leading-relaxed text-text-secondary">

      {getHandoverStatus(selectedClaim) === 'COMPLETED'
        ? 'Bạn có thể xem lại lịch sử trao đổi và kết quả bàn giao vật phẩm.'
        : 'Hai bên có thể nhắn tin để thống nhất thời gian và địa điểm bàn giao vật phẩm.'}

    </p>

    {/* Open conversation */}

    <Link
      to={`/messages/${selectedClaim.id}`}
      className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-dark"
    >

      <MessageCircle size={17} />

      {getHandoverStatus(selectedClaim) === 'COMPLETED'
        ? 'Xem lịch sử cuộc trò chuyện'
        : 'Mở cuộc trò chuyện'}

    </Link>

    {/* Handover */}

    <Link
      to={`/handover/${selectedClaim.id}`}
      className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-primary bg-white px-4 py-2.5 text-sm font-semibold text-primary transition hover:bg-primary-light"
    >

      <Handshake size={18} />

      {getHandoverStatus(selectedClaim) === 'COMPLETED'
        ? 'Xem kết quả bàn giao'
        : 'Xác nhận bàn giao'}

    </Link>

  </div>

)}

                {/* ================= REJECTED STATE ================= */}

                {selectedClaim.status === 'REJECTED' && (

                  <div className="rounded-lg border border-red-100 bg-red-50 p-4">

                    <div className="flex items-center gap-2 text-red-700">

                      <CircleX size={19} />

                      <h3 className="text-sm font-semibold">
                        Yêu cầu đã bị từ chối
                      </h3>

                    </div>

                    <p className="mt-2 text-xs font-medium text-red-800">
                      Lý do từ chối
                    </p>

                    <p className="mt-1 whitespace-pre-wrap break-words text-sm text-red-700">
                      {selectedClaim.rejectionReason ||
                        'Không có lý do cụ thể.'}
                    </p>

                  </div>

                )}

              </section>

            )}

          </div>

        )}

        <p className="mt-5 text-center text-xs text-text-muted">
          LostLink · Chế độ thử nghiệm
        </p>

      </div>

    </main>
  )
}
