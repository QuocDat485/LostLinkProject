import { useState } from 'react'

import {
  Link,
  useParams,
} from 'react-router-dom'

import {
  ArrowLeft,
  ArrowRight,
  Package,
  PackageCheck,
  UserRoundCheck,
  ShieldCheck,
  CircleCheck,
  Clock3,
  MapPin,
  CircleAlert,
  Handshake,
  MessageCircle,
  Lock,
  Info,
} from 'lucide-react'

import { useAuth } from '../../context/auth-context'

import {
  getClaimById,
  getHandoverStatus,
  confirmHandover,
} from '../../services/claimService'

import {
  getReportById,
} from '../../services/reportService'

function formatDateTime(value?: string) {
  if (!value) return 'Chưa xác nhận'

  return new Date(value).toLocaleString('vi-VN')
}

export default function HandoverPage() {
  const { id } = useParams<{ id: string }>()
  const { user } = useAuth()

  const [accepted, setAccepted] = useState(false)
  const [error, setError] = useState('')

  const [, refresh] = useState(0)

  const claim =
    id && user
      ? getClaimById(id, user.userId)
      : undefined

  const report = claim
    ? getReportById(claim.reportId)
    : undefined

  // ================= ACCESS VALIDATION =================

  if (
    !user ||
    !claim ||
    !report ||
    claim.status !== 'APPROVED'
  ) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-8">

        <section className="rounded-xl border border-border bg-white p-8 text-center">

          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-primary-light text-primary">
            <Lock size={28} />
          </div>

          <h1 className="mt-4 text-xl font-bold">
            Không thể truy cập bàn giao
          </h1>

          <p className="mt-2 text-sm text-text-secondary">
            Yêu cầu chưa được chấp thuận,
            không tồn tại hoặc bạn không có
            quyền truy cập.
          </p>

          <Link
            to="/claims"
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white"
          >
            <ArrowLeft size={16} />
            Quay lại yêu cầu nhận đồ
          </Link>

        </section>
      </main>
    )
  }

  // ================= HANDOVER STATE =================

  const isFinder =
    claim.ownerId === user.userId

  const finderConfirmed =
    !!claim.finderConfirmedAt

  const claimantConfirmed =
    !!claim.claimantConfirmedAt

  const status = getHandoverStatus(claim)

  const isCompleted =
    status === 'COMPLETED'

  const alreadyConfirmed =
    isFinder
      ? finderConfirmed
      : claimantConfirmed

  const confirmedCount =
    Number(finderConfirmed) +
    Number(claimantConfirmed)

  const progress =
    confirmedCount * 50

  // ================= CONFIRMATION =================

  function handleConfirm() {
    if (
      !claim ||
      !user ||
      !accepted ||
      alreadyConfirmed
    ) {
      return
    }

    setError('')

    const confirmed = window.confirm(
      isFinder
        ? 'Bạn xác nhận đã giao vật phẩm cho người nhận?'
        : 'Bạn xác nhận đã nhận lại vật phẩm?'
    )

    if (!confirmed) return

    try {
      confirmHandover(
        claim.id,
        user.userId
      )

      setAccepted(false)

      refresh((value) => value + 1)

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Không thể xác nhận bàn giao.'
      )
    }
  }

  // ================= PARTICIPANTS =================

  const participants = [
    {
      title: 'Người nhặt được đồ',
      description: 'Xác nhận đã giao vật phẩm',
      icon: PackageCheck,
      confirmed: finderConfirmed,
      confirmedAt: claim.finderConfirmedAt,
      isCurrentUser: isFinder,
    },
    {
      title: 'Người nhận lại đồ',
      description: 'Xác nhận đã nhận vật phẩm',
      icon: UserRoundCheck,
      confirmed: claimantConfirmed,
      confirmedAt: claim.claimantConfirmedAt,
      isCurrentUser: !isFinder,
    },
  ]

  return (
    <main className="bg-background">

      <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6">

        {/* ================= BACK BUTTON ================= */}

        <Link
          to="/claims"
          className="inline-flex items-center gap-2 text-xs font-semibold text-primary hover:underline"
        >
          <ArrowLeft size={16} />
          Quay lại yêu cầu nhận đồ
        </Link>

        {/* ================= HEADER ================= */}

        <section className="mt-4 flex items-start gap-3">

          <div className="rounded-xl bg-primary-light p-3 text-primary">
            <Handshake size={27} />
          </div>

          <div>

            <h1 className="text-2xl font-bold tracking-tight">
              Xác nhận bàn giao vật phẩm
            </h1>

            <p className="mt-1 text-sm text-text-secondary">
              Cả hai bên cần xác nhận để hoàn tất
              quá trình nhận lại đồ.
            </p>

          </div>

        </section>

        {/* ================= REPORT SUMMARY ================= */}

        <section className="mt-5 flex items-center gap-4 rounded-xl border border-border bg-white p-3">

          <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-primary-light text-primary">

            {report.imageUrl ? (
              <img
                src={report.imageUrl}
                alt={report.title}
                className="h-full w-full object-contain"
              />
            ) : (
              <Package size={32} />
            )}

          </div>

          <div className="min-w-0 flex-1">

            <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">

              {isCompleted
                ? 'FOUND · Đã bàn giao'
                : 'FOUND · Claim đã được duyệt'}

            </span>

            <h2 className="mt-2 break-words text-base font-semibold">
              {report.title}
            </h2>

            <p className="mt-1 flex items-center gap-1 text-xs text-text-secondary">
              <MapPin size={14} />
              {report.location}
            </p>

            <Link
              to={`/reports/${report.id}`}
              className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
              Xem chi tiết vật phẩm
              <ArrowRight size={12} />
            </Link>

<Link
  to={`/messages/${claim.id}`}
  className="ml-3 mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
>

  <MessageCircle size={14} />

  {isCompleted
    ? 'Xem lịch sử tin nhắn'
    : 'Trao đổi với người còn lại'}

</Link>

          </div>

        </section>

        {/* ================= PROGRESS ================= */}

        <section className="mt-4 rounded-xl border border-border bg-white p-4 sm:p-5">

          <div className="flex items-center justify-between gap-3">

            <h2 className="text-base font-semibold">
              Tiến độ bàn giao
            </h2>

            <span className="text-lg font-bold text-primary">
              {progress}%
            </span>

          </div>

          <div
            role="progressbar"
            aria-label="Tiến độ bàn giao"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
            className="mt-3 h-2 overflow-hidden rounded-full bg-primary-light"
          >

            <div
              className="h-full rounded-full bg-primary transition-all duration-300"
              style={{
                width: `${progress}%`,
              }}
            />

          </div>

          <p className="mt-2 text-xs text-text-secondary">
            {confirmedCount}/2 người đã xác nhận
          </p>

          {/* Participants */}

          <div className="mt-4 space-y-3">

            {participants.map((participant) => {

              const Icon = participant.icon

              return (
                <div
                  key={participant.title}
                  className={`rounded-lg border p-3 ${
                    participant.confirmed
                      ? 'border-primary/20 bg-primary-light'
                      : 'border-border bg-background'
                  }`}
                >

                  <div className="flex items-center gap-3">

                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-white text-primary">

                      {participant.confirmed ? (
                        <CircleCheck size={23} />
                      ) : (
                        <Icon size={23} />
                      )}

                    </div>

                    <div className="min-w-0 flex-1">

                      <h3 className="text-sm font-semibold">
                        {participant.title}

                        {participant.isCurrentUser && (
                          <span className="ml-1 text-xs font-normal text-primary">
                            (Bạn)
                          </span>
                        )}

                      </h3>

                      <p className="mt-1 text-xs text-text-secondary">
                        {participant.description}
                      </p>

                    </div>

                    <span
                      className={`shrink-0 rounded-full px-2 py-1 text-[11px] font-semibold ${
                        participant.confirmed
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >

                      {participant.confirmed
                        ? 'Đã xác nhận'
                        : 'Đang chờ'}

                    </span>

                  </div>

                  {participant.confirmedAt && (

                    <p className="mt-2 pl-14 text-xs text-text-secondary">
                      {formatDateTime(
                        participant.confirmedAt
                      )}
                    </p>

                  )}

                </div>
              )
            })}

          </div>

        </section>

        {/* ================= COMPLETED STATE ================= */}

        {isCompleted ? (

          <section className="mt-4 rounded-xl border border-primary/20 bg-primary-light p-6 text-center">

            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-white text-primary">

              <CircleCheck size={36} />

            </div>

            <h2 className="mt-4 text-xl font-bold text-primary-dark">
              Bàn giao thành công!
            </h2>

            <p className="mt-2 text-sm text-text-secondary">
              Cả hai bên đã xác nhận.
              Vật phẩm đã được đánh dấu hoàn thành.
            </p>

            <p className="mt-2 text-xs text-text-secondary">
              Hoàn tất lúc: {formatDateTime(
                claim.completedAt
              )}
            </p>

            <span className="mt-3 inline-flex rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-primary">
              COMPLETED
            </span>

            <Link
              to="/"
              className="mt-5 flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark"
            >
              Quay về trang chủ
              <ArrowRight size={16} />
            </Link>

          </section>

        ) : alreadyConfirmed ? (

          /* ================= WAITING STATE ================= */

          <section className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4">

            <div className="flex items-start gap-3">

              <Clock3
                size={24}
                className="shrink-0 text-amber-700"
              />

              <div>

                <h3 className="text-sm font-semibold text-amber-800">
                  Đang chờ bên còn lại xác nhận
                </h3>

                <p className="mt-1 text-xs leading-relaxed text-amber-700">
                  Bạn đã hoàn thành phần xác nhận
                  của mình. Hệ thống sẽ hoàn tất
                  khi người còn lại xác nhận.
                </p>

              </div>

            </div>

          </section>

        ) : (

          /* ================= CONFIRMATION FORM ================= */

          <section className="mt-4 space-y-4 rounded-xl border border-border bg-white p-4">

            <div className="flex items-start gap-3 rounded-lg bg-amber-50 p-3">

              <Info
                size={20}
                className="shrink-0 text-amber-700"
              />

              <p className="text-xs leading-relaxed text-amber-800">
                Chỉ xác nhận khi việc bàn giao
                vật phẩm đã diễn ra thực tế.
                Thao tác xác nhận không thể
                hoàn tác trong ứng dụng.
              </p>

            </div>

            <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-border p-3">

              <input
                type="checkbox"
                checked={accepted}
                onChange={(e) =>
                  setAccepted(e.target.checked)
                }
                className="mt-0.5 h-4 w-4 shrink-0 accent-primary"
              />

              <span className="text-sm leading-relaxed text-text-secondary">

                {isFinder
                  ? 'Tôi xác nhận đã giao vật phẩm cho người được chấp thuận nhận đồ.'
                  : 'Tôi xác nhận đã nhận lại đúng vật phẩm của mình.'}

              </span>

            </label>

            {error && (

              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700"
              >
                <CircleAlert
                  size={17}
                  className="shrink-0"
                />

                {error}
              </div>

            )}

            <button
              type="button"
              disabled={!accepted}
              onClick={handleConfirm}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-50"
            >

              <ShieldCheck size={18} />

              {isFinder
                ? 'Xác nhận đã giao đồ'
                : 'Xác nhận đã nhận đồ'}

            </button>

          </section>

        )}

        <p className="mt-4 text-center text-xs text-text-muted">
          LostLink · Chế độ thử nghiệm
        </p>

      </div>

    </main>
  )
}
