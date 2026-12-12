
import {
  Link,
  useParams,
} from 'react-router-dom'

import {
  ArrowLeft,
  ChevronRight,
  MapPin,
  CalendarDays,
  Clock3,
  Package,
  Smartphone,
  Backpack,
  CreditCard,
  FileText,
  ShieldCheck,
  SearchX,
  UserRound,
  Lock,
  ArrowRight,
  CircleCheck,
} from 'lucide-react'

import { useAuth } from '../../context/auth-context'

import {
  hasActiveClaim,
  hasApprovedClaim,
} from '../../services/claimService'

import {
  getReportById,
  getReports,
} from '../../services/reportService'

import ReportCard from '../../components/common/ReportCard'

import type {
  ReportCategory,
} from '../../types/report'

const categoryIcons = {
  'Điện tử': Smartphone,
  'Ví & phụ kiện': CreditCard,
  'Giấy tờ': FileText,
  'Balo & túi': Backpack,
  'Khác': Package,
} satisfies Record<ReportCategory, typeof Package>

function formatDate(date?: string) {
  if (!date) return 'Chưa cập nhật'

  const parsedDate = new Date(`${date}T00:00:00`)

  if (Number.isNaN(parsedDate.getTime())) {
    return 'Chưa cập nhật'
  }

  return parsedDate.toLocaleDateString('vi-VN')
}

export default function ReportDetailPage() {
  const { id } = useParams<{ id: string }>()

  const {
    user,
    isAuthenticated,
    isLoading,
  } = useAuth()

  const report = id
    ? getReportById(id)
    : undefined

  // ================= REPORT NOT FOUND =================

  if (!report) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-8">

        <div className="rounded-xl border border-border bg-white p-8 text-center">

          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-xl bg-primary-light text-primary">
            <SearchX size={32} />
          </div>

          <h1 className="mt-4 text-xl font-bold">
            Không tìm thấy vật phẩm
          </h1>

          <p className="mt-2 text-sm text-text-secondary">
            Bài đăng không tồn tại hoặc dữ liệu
            thử nghiệm đã bị xóa.
          </p>

          <Link
            to="/"
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark"
          >
            <ArrowLeft size={16} />
            Quay về trang chủ
          </Link>

        </div>
      </main>
    )
  }

  // ================= REPORT STATUS =================

  const isLost = report.type === 'LOST'
  const isCompleted = report.status === 'COMPLETED'

  const isOwner =
    !!user &&
    report.ownerId === user.userId

  // Kiểm tra người dùng đã gửi Claim hay chưa
  const alreadyClaimed =
    !!user &&
    hasActiveClaim(report.id, user.userId)

  // Kiểm tra vật phẩm đã có Claim được duyệt
  const alreadyApproved =
    hasApprovedClaim(report.id)

  const Icon = categoryIcons[report.category]

  const listPath = isLost
    ? '/lost'
    : '/found'

  // ================= RELATED REPORTS =================

  const relatedReports = getReports()
    .filter((item) => item.id !== report.id)
    .sort((a, b) => {
      const scoreA =
        Number(a.category === report.category) * 2 +
        Number(a.type !== report.type)

      const scoreB =
        Number(b.category === report.category) * 2 +
        Number(b.type !== report.type)

      return scoreB - scoreA
    })
    .slice(0, 4)

  // ================= REPORT INFORMATION =================

  const information = [
    {
      icon: Package,
      label: 'Danh mục',
      value: report.category,
    },
    {
      icon: MapPin,
      label: 'Khu vực',
      value: report.location,
    },
    {
      icon: CalendarDays,
      label: isLost
        ? 'Ngày mất'
        : 'Ngày nhặt được',
      value: formatDate(report.occurredDate),
    },
    {
      icon: Clock3,
      label: 'Thời gian đăng',
      value: report.postedLabel,
    },
  ]

  // ================= ACTION DESCRIPTION =================

  const actionDescription = isLoading
    ? 'Đang kiểm tra trạng thái đăng nhập.'
    : isCompleted
      ? 'Quá trình bàn giao vật phẩm đã hoàn tất.'
    : isOwner
      ? 'Bạn đang xem bài đăng của mình.'
      : isLost
        ? 'Chức năng liên hệ về vật phẩm sẽ được hoàn thiện sau.'
        : !isAuthenticated
          ? 'Đăng nhập để gửi hoặc theo dõi yêu cầu nhận đồ.'
          : alreadyClaimed
            ? 'Bạn đã gửi yêu cầu. Hãy theo dõi kết quả xét duyệt.'
            : alreadyApproved
              ? 'Vật phẩm đã có người được chấp thuận nhận lại.'
              : 'Bạn cần xác minh quyền sở hữu trước khi nhận lại vật phẩm.'

  return (
    <main className="bg-background">

      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">

        {/* ================= BREADCRUMB ================= */}

        <div className="mb-4 flex flex-wrap items-center gap-2 text-xs text-text-secondary">

          <Link
            to="/"
            className="hover:text-primary"
          >
            Trang chủ
          </Link>

          <ChevronRight size={13} />

          <Link
            to={listPath}
            className="hover:text-primary"
          >
            {isLost
              ? 'Đồ bị mất'
              : 'Đồ nhặt được'}
          </Link>

          <ChevronRight size={13} />

          <span className="font-medium text-primary">
            Chi tiết vật phẩm
          </span>

        </div>

        {/* ================= BACK BUTTON ================= */}

        <Link
          to={listPath}
          className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
        >
          <ArrowLeft size={16} />
          Quay lại danh sách
        </Link>

        {/* ================= MAIN CONTENT ================= */}

        <div className="grid items-start gap-5 lg:grid-cols-[1fr_1.1fr]">

          {/* ================= IMAGE PANEL ================= */}

          <section className="rounded-xl border border-border bg-white p-3">

            <div className="relative flex aspect-[4/3] max-h-80 items-center justify-center overflow-hidden rounded-lg bg-primary-light">

              {report.imageUrl ? (

                <img
                  src={report.imageUrl}
                  alt={report.title}
                  className="h-full w-full object-contain"
                />

              ) : (

                <div className="flex flex-col items-center gap-3 text-primary">

                  <div className="flex h-24 w-24 items-center justify-center rounded-2xl bg-white/70">

                    <Icon
                      size={50}
                      strokeWidth={1.5}
                    />

                  </div>

                  <span className="text-xs">
                    Ảnh minh họa
                  </span>

                </div>

              )}

              <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-xs font-medium">
                {report.category}
              </span>

            </div>

            <p className="mt-3 text-center text-xs text-text-muted">

              {report.imageUrl
                ? 'Hình ảnh do người đăng cung cấp'
                : 'Vật phẩm chưa có hình ảnh thực tế'}

            </p>

          </section>

          {/* ================= INFORMATION PANEL ================= */}

          <section className="min-w-0 rounded-xl border border-border bg-white p-5">

            {/* ================= STATUS ================= */}

            <div className="flex flex-wrap items-center gap-2">

              <span
                className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                  isLost
                    ? 'bg-red-50 text-red-700'
                    : 'bg-emerald-50 text-emerald-800'
                }`}
              >

                {isCompleted
                  ? 'COMPLETED · Đã bàn giao'
                  : isLost
                  ? 'LOST · Đang tìm'
                  : alreadyApproved
                    ? 'FOUND · Đã xác minh chủ sở hữu'
                    : 'FOUND · Đang tìm chủ'}

              </span>

              {isOwner && (

                <span className="rounded-full bg-primary-light px-3 py-1.5 text-xs font-medium text-primary">
                  Bài đăng của bạn
                </span>

              )}

              {!isLost && alreadyApproved && !isCompleted && (

                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">

                  <CircleCheck size={13} />

                  Claim Approved

                </span>

              )}

            </div>

            {/* ================= TITLE ================= */}

            <h1 className="mt-3 break-words text-2xl font-bold tracking-tight">
              {report.title}
            </h1>

            <p className="mt-1 break-all text-xs text-text-muted">
              Mã bài đăng: {report.id}
            </p>

            {/* ================= INFORMATION ================= */}

            <div className="my-4 border-y border-border py-4">

              <div className="grid gap-4 sm:grid-cols-2">

                {information.map((item) => {

                  const InfoIcon = item.icon

                  return (
                    <div
                      key={item.label}
                      className="flex items-center gap-3"
                    >

                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-light text-primary">

                        <InfoIcon size={17} />

                      </div>

                      <div className="min-w-0">

                        <p className="text-xs text-text-secondary">
                          {item.label}
                        </p>

                        <p className="mt-0.5 break-words text-sm font-semibold">
                          {item.value}
                        </p>

                      </div>

                    </div>
                  )
                })}

              </div>

            </div>

            {/* ================= DESCRIPTION ================= */}

            <div>

              <h2 className="text-sm font-semibold">
                Mô tả vật phẩm
              </h2>

              <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-text-secondary">
                {report.description}
              </p>

            </div>

{isCompleted && (

  <div className="mt-4 flex items-start gap-3 rounded-lg border border-primary/20 bg-primary-light p-3">

    <CircleCheck
      size={21}
      className="shrink-0 text-primary"
    />

    <div>

      <h3 className="text-sm font-semibold text-primary-dark">
        Vật phẩm đã được bàn giao
      </h3>

      <p className="mt-1 text-xs text-text-secondary">
        Người nhặt và người nhận đã xác nhận
        hoàn tất bàn giao vật phẩm.
      </p>

    </div>

  </div>

)}

            {/* ================= ACTIONS ================= */}

            <div className="mt-5 border-t border-border pt-4">

              {/* Checking Authentication */}

              {isLoading ? (

                <p className="text-center text-sm text-text-secondary">
                  Đang kiểm tra tài khoản...
                </p>

              /* Owner of Report */

              ) : isOwner ? (

                <div className="space-y-2">

                  <Link
                    to="/my-reports"
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-dark"
                  >

                    <UserRound size={17} />

                    Quản lý bài đăng của tôi

                  </Link>

                  {!isLost && (

                    <Link
                      to="/claims"
                      className="flex w-full items-center justify-center gap-2 rounded-lg border border-primary/30 bg-primary-light px-4 py-2.5 text-sm font-semibold text-primary transition hover:bg-primary/15"
                    >

                      <ShieldCheck size={17} />

                      Xét duyệt yêu cầu nhận đồ

                    </Link>

                  )}

                </div>

              /* Guest User */

              ) : !isAuthenticated ? (

                <Link
                  to="/login"
                  state={{
                    from: `/reports/${report.id}`,
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-dark"
                >

                  <Lock size={17} />

                  Đăng nhập để tiếp tục

                </Link>

              /* LOST Report */

              ) : isLost ? (

                <button
                  type="button"
                  disabled
                  className="flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white opacity-50"
                >

                  <ShieldCheck size={18} />

                  Tôi đã tìm thấy vật phẩm

                </button>

              /* User Already Submitted Claim */

              ) : alreadyClaimed ? (

                <Link
                  to="/claims"
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-primary/30 bg-primary-light px-4 py-2.5 text-sm font-semibold text-primary transition hover:bg-primary/15"
                >

                  <ShieldCheck size={18} />

                  Xem yêu cầu đã gửi

                </Link>

              /* Another Claim Already Approved */

              ) : alreadyApproved || isCompleted ? (

                <button
                  type="button"
                  disabled
                  className="flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-lg border border-border bg-background px-4 py-2.5 text-sm font-semibold text-text-muted"
                >

                  <CircleCheck size={18} />

                  {isCompleted ? 'Vật phẩm đã được bàn giao' : 'Đã có người được duyệt nhận đồ'}

                </button>

              /* Submit New Claim */

              ) : (

                <Link
                  to={`/reports/${report.id}/claim`}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-dark"
                >

                  <ShieldCheck size={18} />

                  Yêu cầu nhận lại đồ

                </Link>

              )}

              <p className="mt-2 text-center text-xs leading-relaxed text-text-muted">
                {actionDescription}
              </p>

            </div>

          </section>

        </div>

        {/* ================= SAFETY NOTICE ================= */}

        <section className="mt-5 rounded-xl border border-primary/10 bg-primary-light p-4">

          <div className="flex items-start gap-3">

            <div className="rounded-lg bg-white p-2 text-primary">
              <ShieldCheck size={22} />
            </div>

            <div>

              <h3 className="text-sm font-semibold text-primary-dark">
                Nhận lại vật phẩm an toàn
              </h3>

              <p className="mt-1 text-xs leading-relaxed text-text-secondary">
                LostLink sử dụng quy trình xác minh
                quyền sở hữu trước khi cho phép
                người dùng liên hệ và bàn giao vật phẩm.
              </p>

            </div>

          </div>

          <div className="mt-4 grid gap-2 sm:grid-cols-4">

            {[
              'Gửi yêu cầu',
              'Xác minh sở hữu',
              'Trao đổi thông tin',
              'Bàn giao vật phẩm',
            ].map((step, index) => (

              <div
                key={step}
                className="flex items-center gap-2 rounded-lg bg-white/80 p-2.5"
              >

                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-white">
                  {index + 1}
                </span>

                <span className="text-xs font-medium">
                  {step}
                </span>

              </div>

            ))}

          </div>

        </section>

        {/* ================= RELATED REPORTS ================= */}

        {relatedReports.length > 0 && (

          <section className="mt-7">

            <div className="flex flex-wrap items-center justify-between gap-3">

              <div>

                <h2 className="text-xl font-bold">
                  Vật phẩm liên quan
                </h2>

                <p className="mt-1 text-xs text-text-secondary">
                  Gợi ý theo danh mục và loại bài đăng.
                </p>

              </div>

              <Link
                to={isLost ? '/found' : '/lost'}
                className="flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
              >

                Khám phá thêm

                <ArrowRight size={15} />

              </Link>

            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">

              {relatedReports.map((item) => (

                <ReportCard
                  key={item.id}
                  report={item}
                />

              ))}

            </div>

          </section>

        )}

      </div>

    </main>
  )
}
