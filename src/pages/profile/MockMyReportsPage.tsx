import { useState } from 'react'
import { Link } from 'react-router-dom'

import {
  Plus,
  Search,
  Package,
  Layers,
  CircleCheck,
  Pencil,
  Trash2,
  MapPin,
  Clock3,
  ArrowUpRight,
  Sparkles,
  ShieldCheck,
  Handshake,
  Lock,
  SearchX,
  CircleAlert,
  X,
} from 'lucide-react'

import { useAuth } from '../../context/auth-context'

import {
  getMyReports,
} from '../../services/reportService'

import {
  getReceivedClaims,
  getHandoverStatus,
} from '../../services/claimService'

import {
  getReportManagementPermission,
  updateMyReport,
  deleteMyReport,
} from '../../services/reportManagementService'

import {
  getMyMatches,
} from '../../services/matchingService'

import { matchesSearch } from '../../utils/search'

import ReportStatusBadge from '../../components/common/ReportStatusBadge'

import EditReportForm from '../../components/common/EditReportForm'

import type {
  ReportType,
  UpdateReportInput,
} from '../../types/report'

type TypeFilter = ReportType | 'ALL'

type StatusFilter =
  | 'ALL'
  | 'OPEN'
  | 'PENDING'
  | 'HANDOVER'
  | 'COMPLETED'

const typeFilters = [
  { value: 'ALL', label: 'Tất cả' },
  { value: 'LOST', label: 'Đồ bị mất' },
  { value: 'FOUND', label: 'Đồ nhặt được' },
] as const

export default function MyReportsPage() {
  const { user } = useAuth()

  const [query, setQuery] =
    useState('')

  const [typeFilter, setTypeFilter] =
    useState<TypeFilter>('ALL')

  const [statusFilter, setStatusFilter] =
    useState<StatusFilter>('ALL')

  const [editingId, setEditingId] =
    useState<string | null>(null)

  const [error, setError] =
    useState('')

  const [success, setSuccess] =
    useState('')

  const [, refresh] = useState(0)

  const userId = user?.userId || ''

  // ================= GET DATA =================

  const reports = getMyReports(userId)

  const receivedClaims =
    getReceivedClaims(userId)

  const matches = getMyMatches(userId)

  const editingReport = reports.find(
    (report) => report.id === editingId
  )

  // ================= STATISTICS =================

  const lostCount = reports.filter(
    (report) => report.type === 'LOST'
  ).length

  const foundCount = reports.filter(
    (report) => report.type === 'FOUND'
  ).length

  const completedCount = reports.filter(
    (report) => report.status === 'COMPLETED'
  ).length

  const statistics = [
    {
      label: 'Tổng bài đăng',
      value: reports.length,
      icon: Layers,
      color: 'bg-primary-light text-primary',
    },
    {
      label: 'Đồ bị mất',
      value: lostCount,
      icon: Search,
      color: 'bg-red-50 text-red-600',
    },
    {
      label: 'Đồ nhặt được',
      value: foundCount,
      icon: Package,
      color: 'bg-emerald-50 text-emerald-700',
    },
    {
      label: 'Đã bàn giao',
      value: completedCount,
      icon: CircleCheck,
      color: 'bg-primary-light text-primary',
    },
  ]

  // ================= FILTER REPORTS =================

  const filteredReports = reports.filter(
    (report) => {

      const reportClaims =
        receivedClaims.filter(
          (claim) =>
            claim.reportId === report.id
        )

      const approved = reportClaims.some(
        (claim) => claim.status === 'APPROVED'
      )

      const pending = reportClaims.some(
        (claim) => claim.status === 'PENDING'
      )

      const completed =
        report.status === 'COMPLETED'

      const typeMatched =
        typeFilter === 'ALL' ||
        report.type === typeFilter

      const textMatched =
        !query.trim() ||
        matchesSearch(query, [
          report.title,
          report.category,
          report.location,
          report.description,
        ])

      const statusMatched =
        statusFilter === 'ALL' ||
        (
          statusFilter === 'OPEN' &&
          !completed &&
          !approved &&
          !pending
        ) ||
        (
          statusFilter === 'PENDING' &&
          !completed &&
          pending
        ) ||
        (
          statusFilter === 'HANDOVER' &&
          !completed &&
          approved
        ) ||
        (
          statusFilter === 'COMPLETED' &&
          completed
        )

      return (
        typeMatched &&
        textMatched &&
        statusMatched
      )
    }
  )

  // ================= EDIT =================

  function handleEdit(reportId: string) {
    setError('')
    setSuccess('')

    const permission =
      getReportManagementPermission(
        reportId,
        userId
      )

    if (!permission.allowed) {
      setError(permission.reason)
      return
    }

    setEditingId(reportId)
  }

  function handleSave(
    input: UpdateReportInput
  ) {
    if (!editingId || !userId) {
      throw new Error(
        'Thông tin chỉnh sửa không hợp lệ.'
      )
    }

    updateMyReport(
      editingId,
      userId,
      input
    )

    setEditingId(null)

    setSuccess(
      'Đã cập nhật bài đăng thành công.'
    )

    refresh((value) => value + 1)
  }

  // ================= DELETE =================

  function handleDelete(reportId: string) {
    setError('')
    setSuccess('')

    const permission =
      getReportManagementPermission(
        reportId,
        userId
      )

    if (!permission.allowed) {
      setError(permission.reason)
      return
    }

    const report = reports.find(
      (item) => item.id === reportId
    )

    if (!report) return

    const confirmed = window.confirm(
      `Bạn có chắc chắn muốn xóa bài đăng "${report.title}"? Thao tác này không thể hoàn tác.`
    )

    if (!confirmed) return

    try {
      deleteMyReport(
        reportId,
        userId
      )

      if (editingId === reportId) {
        setEditingId(null)
      }

      setSuccess(
        'Đã xóa bài đăng thành công.'
      )

      refresh((value) => value + 1)

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Không thể xóa bài đăng.'
      )
    }
  }

  function resetFilters() {
    setQuery('')
    setTypeFilter('ALL')
    setStatusFilter('ALL')
  }

  return (
    <main className="bg-background">

      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">

        {/* ================= HEADER ================= */}

        <section className="flex flex-wrap items-start justify-between gap-4">

          <div className="flex items-start gap-3">

            <div className="rounded-xl bg-primary-light p-3 text-primary">
              <Layers size={25} />
            </div>

            <div>

              <h1 className="text-2xl font-bold tracking-tight">
                Bài đăng của tôi
              </h1>

              <p className="mt-1 text-sm text-text-secondary">
                Quản lý vật phẩm và theo dõi
                quá trình nhận lại đồ.
              </p>

            </div>

          </div>

          <Link
            to="/reports/create?type=LOST"
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark"
          >

            <Plus size={17} />

            Đăng bài mới

          </Link>

        </section>

        {/* ================= STATISTICS ================= */}

        <section className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">

          {statistics.map((item) => {

            const Icon = item.icon

            return (
              <div
                key={item.label}
                className="rounded-xl border border-border bg-white p-4"
              >

                <div className={`inline-flex rounded-lg p-2 ${item.color}`}>
                  <Icon size={19} />
                </div>

                <p className="mt-2 text-2xl font-bold">
                  {item.value}
                </p>

                <p className="mt-1 text-xs text-text-secondary">
                  {item.label}
                </p>

              </div>
            )
          })}

        </section>

        {/* ================= QUICK LINKS ================= */}

        <section className="mt-4 grid gap-3 sm:grid-cols-2">

          <Link
            to="/matches"
            className="flex items-center gap-3 rounded-xl border border-border bg-white p-3 transition hover:border-primary/30"
          >

            <div className="rounded-lg bg-primary-light p-2.5 text-primary">
              <Sparkles size={21} />
            </div>

            <div className="min-w-0 flex-1">

              <p className="text-sm font-semibold">
                Vật phẩm được đề xuất
              </p>

              <p className="mt-1 text-xs text-text-secondary">
                {matches.length} cặp đề xuất
              </p>

            </div>

            <ArrowUpRight
              size={16}
              className="text-primary"
            />

          </Link>

          <Link
            to="/claims"
            className="flex items-center gap-3 rounded-xl border border-border bg-white p-3 transition hover:border-primary/30"
          >

            <div className="rounded-lg bg-primary-light p-2.5 text-primary">
              <ShieldCheck size={21} />
            </div>

            <div className="min-w-0 flex-1">

              <p className="text-sm font-semibold">
                Yêu cầu nhận đồ
              </p>

              <p className="mt-1 text-xs text-text-secondary">

                {
                  receivedClaims.filter(
                    (claim) =>
                      claim.status === 'PENDING'
                  ).length
                }

                {' '}yêu cầu chờ xét duyệt

              </p>

            </div>

            <ArrowUpRight
              size={16}
              className="text-primary"
            />

          </Link>

        </section>

        {/* ================= MESSAGES ================= */}

        {success && (

          <div
            role="status"
            className="mt-4 flex items-center gap-2 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700"
          >

            <CircleCheck size={18} />

            <span className="flex-1">
              {success}
            </span>

            <button
              type="button"
              onClick={() => setSuccess('')}
              aria-label="Đóng thông báo"
            >
              <X size={16} />
            </button>

          </div>

        )}

        {error && (

          <div
            role="alert"
            className="mt-4 flex items-center gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700"
          >

            <CircleAlert size={18} />

            <span className="flex-1">
              {error}
            </span>

            <button
              type="button"
              onClick={() => setError('')}
              aria-label="Đóng lỗi"
            >
              <X size={16} />
            </button>

          </div>

        )}

        {/* ================= EDIT FORM ================= */}

        {editingReport && (

          <section className="mt-5">

            <EditReportForm
              key={editingReport.id}
              report={editingReport}
              onSave={handleSave}
              onCancel={() => setEditingId(null)}
            />

          </section>

        )}

        {/* ================= SEARCH AND FILTERS ================= */}

        <section className="mt-6 rounded-xl border border-border bg-white p-3">

          <div className="flex flex-col gap-3 sm:flex-row">

            <div className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-border bg-background px-3">

              <Search
                size={18}
                className="shrink-0 text-primary"
              />

              <input
                type="search"
                aria-label="Tìm bài đăng"
                value={query}
                onChange={(e) =>
                  setQuery(e.target.value)
                }
                placeholder="Tìm bài đăng của bạn..."
                className="min-w-0 flex-1 bg-transparent py-2.5 text-sm outline-none"
              />

            </div>

            <select
              aria-label="Lọc trạng thái"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(
                  e.target.value as StatusFilter
                )
              }
              className="rounded-lg border border-border bg-white px-3 py-2.5 text-sm outline-none focus:border-primary"
            >

              <option value="ALL">
                Tất cả trạng thái
              </option>

              <option value="OPEN">
                Đang tìm kiếm
              </option>

              <option value="PENDING">
                Chờ xét duyệt
              </option>

              <option value="HANDOVER">
                Chờ bàn giao
              </option>

              <option value="COMPLETED">
                Đã bàn giao
              </option>

            </select>

          </div>

          <div className="mt-3 flex flex-wrap gap-2">

            {typeFilters.map((item) => (

              <button
                key={item.value}
                type="button"
                aria-pressed={
                  typeFilter === item.value
                }
                onClick={() =>
                  setTypeFilter(item.value)
                }
                className={`rounded-lg px-3 py-2 text-xs font-semibold ${
                  typeFilter === item.value
                    ? 'bg-primary text-white'
                    : 'bg-background text-text-secondary hover:bg-primary-light'
                }`}
              >
                {item.label}
              </button>

            ))}

          </div>

        </section>

        {/* ================= REPORTS LIST ================= */}

        <div className="mt-5 flex items-center justify-between gap-3">

          <h2 className="text-lg font-semibold">
            Danh sách bài đăng
          </h2>

          <span className="text-xs font-medium text-text-secondary">
            {filteredReports.length} bài đăng
          </span>

        </div>

        {filteredReports.length > 0 ? (

          <section className="mt-3 space-y-3">

            {filteredReports.map((report) => {

              const reportClaims =
                receivedClaims.filter(
                  (claim) =>
                    claim.reportId === report.id
                )

              const pendingCount =
                reportClaims.filter(
                  (claim) =>
                    claim.status === 'PENDING'
                ).length

              const approvedClaim =
                reportClaims.find(
                  (claim) =>
                    claim.status === 'APPROVED'
                )

              const matchCount =
                matches.filter(
                  (match) =>
                    match.sourceReport.id === report.id
                ).length

              const permission =
                getReportManagementPermission(
                  report.id,
                  userId
                )

              const handoverStatus =
                approvedClaim
                  ? getHandoverStatus(approvedClaim)
                  : null

              const confirmedCount =
                Number(
                  !!approvedClaim?.finderConfirmedAt
                ) +
                Number(
                  !!approvedClaim?.claimantConfirmedAt
                )

              return (
                <article
                  key={report.id}
                  className="rounded-xl border border-border bg-white p-3 sm:p-4"
                >

                  {/* Report main information */}

                  <div className="flex flex-col gap-3 sm:flex-row">

                    <div className="flex h-24 w-full shrink-0 items-center justify-center overflow-hidden rounded-lg bg-primary-light text-primary sm:w-28">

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

                      <div className="flex flex-wrap items-center gap-2">

                        <span className={`rounded-full px-2 py-1 text-[11px] font-semibold ${
                          report.type === 'LOST'
                            ? 'bg-red-50 text-red-700'
                            : 'bg-emerald-50 text-emerald-700'
                        }`}>

                          {report.type}

                        </span>

                        <ReportStatusBadge
                          report={report}
                          claims={reportClaims}
                        />

                      </div>

                      <h3 className="mt-2 break-words text-base font-semibold">

                        <Link
                          to={`/reports/${report.id}`}
                          className="hover:text-primary"
                        >
                          {report.title}
                        </Link>

                      </h3>

                      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-text-secondary">

                        <span className="flex items-center gap-1">
                          <MapPin size={14} />
                          {report.location}
                        </span>

                        <span className="flex items-center gap-1">
                          <Clock3 size={14} />

                          {report.createdAt
                            ? new Date(
                                report.createdAt
                              ).toLocaleDateString('vi-VN')
                            : report.postedLabel}

                        </span>

                        <span>
                          {report.category}
                        </span>

                      </div>

                      <p className="mt-2 line-clamp-2 break-words text-xs leading-relaxed text-text-secondary">
                        {report.description}
                      </p>

                    </div>

                    {/* Edit and delete */}

                    <div className="flex shrink-0 items-start gap-2">

                      <button
                        type="button"
                        disabled={!permission.allowed}
                        title={
                          permission.allowed
                            ? 'Chỉnh sửa'
                            : permission.reason
                        }
                        aria-label={`Chỉnh sửa ${report.title}`}
                        onClick={() =>
                          handleEdit(report.id)
                        }
                        className="rounded-lg border border-border p-2 text-primary transition hover:bg-primary-light disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Pencil size={17} />
                      </button>

                      <button
                        type="button"
                        disabled={!permission.allowed}
                        title={
                          permission.allowed
                            ? 'Xóa bài đăng'
                            : permission.reason
                        }
                        aria-label={`Xóa ${report.title}`}
                        onClick={() =>
                          handleDelete(report.id)
                        }
                        className="rounded-lg border border-red-100 p-2 text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Trash2 size={17} />
                      </button>

                    </div>

                  </div>

                  {/* ================= BUSINESS INFORMATION ================= */}

                  <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border pt-3">

                    {report.type === 'FOUND' && (

                      <span className="inline-flex items-center gap-1.5 rounded-lg bg-background px-2.5 py-1.5 text-xs text-text-secondary">

                        <ShieldCheck size={14} />

                        {reportClaims.length} yêu cầu

                      </span>

                    )}

                    {pendingCount > 0 && (

                      <span className="rounded-lg bg-amber-50 px-2.5 py-1.5 text-xs font-medium text-amber-700">
                        {pendingCount} chờ xét duyệt
                      </span>

                    )}

                    {matchCount > 0 && (

                      <Link
                        to="/matches"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-primary-light px-2.5 py-1.5 text-xs font-medium text-primary"
                      >

                        <Sparkles size={14} />

                        {matchCount} đề xuất

                      </Link>

                    )}

                    {handoverStatus && (

                      <span className="rounded-lg bg-primary-light px-2.5 py-1.5 text-xs font-medium text-primary">

                        {confirmedCount}/2 đã xác nhận

                      </span>

                    )}

                  </div>

                  {/* ================= MANAGEMENT ACTIONS ================= */}

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3">

                    <div className="flex flex-wrap gap-2">

                      <Link
                        to={`/reports/${report.id}`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-semibold text-primary hover:bg-primary-light"
                      >

                        Xem chi tiết

                        <ArrowUpRight size={13} />

                      </Link>

                      {report.type === 'FOUND' &&
                        reportClaims.length > 0 && (

                          <Link
                            to="/claims"
                            className="inline-flex items-center gap-1.5 rounded-lg border border-primary/20 bg-primary-light px-3 py-2 text-xs font-semibold text-primary"
                          >

                            <ShieldCheck size={14} />

                            Quản lý yêu cầu

                          </Link>

                        )}

                      {approvedClaim && (

                        <Link
                          to={`/handover/${approvedClaim.id}`}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-white hover:bg-primary-dark"
                        >

                          <Handshake size={15} />

                          {handoverStatus === 'COMPLETED'
                            ? 'Xem bàn giao'
                            : 'Tiến hành bàn giao'}

                        </Link>

                      )}

                    </div>

                    {!permission.allowed && (

                      <span className="flex items-center gap-1.5 text-[11px] text-text-muted">

                        <Lock size={13} />

                        {permission.reason}

                      </span>

                    )}

                  </div>

                </article>
              )
            })}

          </section>

        ) : (

          /* ================= EMPTY STATE ================= */

          <section className="mt-4 rounded-xl border border-dashed border-border bg-white p-8 text-center">

            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-primary-light text-primary">

              {reports.length === 0
                ? <Package size={28} />
                : <SearchX size={28} />}

            </div>

            <h3 className="mt-4 text-lg font-semibold">

              {reports.length === 0
                ? 'Bạn chưa có bài đăng nào'
                : 'Không tìm thấy bài đăng phù hợp'}

            </h3>

            <p className="mt-2 text-sm text-text-secondary">

              {reports.length === 0
                ? 'Tạo bài đăng đầu tiên để bắt đầu tìm kiếm vật phẩm.'
                : 'Hãy thử thay đổi từ khóa hoặc bộ lọc.'}

            </p>

            {reports.length === 0 ? (

              <div className="mt-4 flex flex-wrap justify-center gap-2">

                <Link
                  to="/reports/create?type=LOST"
                  className="rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white"
                >
                  Báo mất đồ
                </Link>

                <Link
                  to="/reports/create?type=FOUND"
                  className="rounded-lg border border-primary/30 px-4 py-2.5 text-sm font-semibold text-primary"
                >
                  Báo nhặt được đồ
                </Link>

              </div>

            ) : (

              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white"
              >
                Xóa bộ lọc
              </button>

            )}

          </section>

        )}

        <p className="mt-5 text-center text-xs text-text-muted">
          LostLink · Quản lý bài đăng thử nghiệm
        </p>

      </div>
    </main>
  )
}
