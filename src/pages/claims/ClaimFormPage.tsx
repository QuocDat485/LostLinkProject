
import { useState } from 'react'

import type {
  ChangeEvent,
  FormEvent,
} from 'react'

import {
  Link,
  useParams,
} from 'react-router-dom'

import {
  ArrowLeft,
  ShieldCheck,
  ImagePlus,
  Package,
  MapPin,
  Lock,
  X,
  Send,
  CircleAlert,
  CheckCircle2,
  Clock3,
  SearchX,
} from 'lucide-react'

import { useAuth } from '../../context/auth-context'

import { CAMPUS_LOCATIONS } from '../../constants/report'

import { getReportById } from '../../services/reportService'

import {
  createClaim,
  hasActiveClaim,
  hasApprovedClaim,
} from '../../services/claimService'

import type { Claim } from '../../types/claim'

const MAX_IMAGE_SIZE = 5 * 1024 * 1024

const ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
]

const inputClass =
  'mt-2 w-full rounded-lg border border-border bg-white px-3 py-2.5 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/10'

function getToday() {
  const now = new Date()

  const year = now.getFullYear()

  const month = String(
    now.getMonth() + 1
  ).padStart(2, '0')

  const day = String(
    now.getDate()
  ).padStart(2, '0')

  return `${year}-${month}-${day}`
}

export default function ClaimFormPage() {
  const { id } = useParams<{ id: string }>()
  const { user } = useAuth()

  const report = id
    ? getReportById(id)
    : undefined

  // ================= FORM STATE =================

  const [itemFeatures, setItemFeatures] =
    useState('')

  const [uniqueFeatures, setUniqueFeatures] =
    useState('')

  const [lostDate, setLostDate] =
    useState('')

  const [estimatedTime, setEstimatedTime] =
    useState('')

  const [lastSeenLocation, setLastSeenLocation] =
    useState('')

  const [circumstances, setCircumstances] =
    useState('')

  const [evidence, setEvidence] =
    useState<File | null>(null)

  const [accepted, setAccepted] =
    useState(false)

  const [error, setError] =
    useState('')

  const [imageError, setImageError] =
    useState('')

  const [submittedClaim, setSubmittedClaim] =
    useState<Claim | null>(null)

  const isValid =
    itemFeatures.trim().length > 0 &&
    uniqueFeatures.trim().length > 0 &&
    lastSeenLocation !== '' &&
    (!lostDate || lostDate <= getToday()) &&
    accepted

  const isOwner =
    !!user && report?.ownerId === user.userId

  const alreadyClaimed =
    !!report &&
    !!user &&
    hasActiveClaim(report.id, user.userId)

  // ================= IMAGE VALIDATION =================

  function handleEvidenceChange(
    e: ChangeEvent<HTMLInputElement>
  ) {
    const file = e.currentTarget.files?.[0]

    e.currentTarget.value = ''

    if (!file) return

    setEvidence(null)
    setImageError('')

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setImageError(
        'Chỉ hỗ trợ hình ảnh JPG, PNG và WebP.'
      )
      return
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setImageError(
        'Hình ảnh không được vượt quá 5 MB.'
      )
      return
    }

    setEvidence(file)
  }

  function removeEvidence() {
    setEvidence(null)
    setImageError('')
  }

  // ================= SUBMIT CLAIM =================

  function handleSubmit(
    e: FormEvent<HTMLFormElement>
  ) {
    e.preventDefault()
    setError('')

    if (!report || !user) {
      setError('Thông tin tài khoản hoặc vật phẩm không hợp lệ.')
      return
    }

    if (!isValid) {
      setError(
        'Vui lòng điền đầy đủ thông tin bắt buộc.'
      )
      return
    }

    if (imageError) {
      setError('Vui lòng xử lý lỗi bằng chứng trước khi gửi.')
      return
    }

    if (submittedClaim) return

    try {
      const claim = createClaim({
        reportId: report.id,
        claimantId: user.userId,

        itemFeatures: itemFeatures.trim(),
        uniqueFeatures: uniqueFeatures.trim(),

        lostDate: lostDate || undefined,

        estimatedTime:
          estimatedTime.trim() || undefined,

        lastSeenLocation,

        circumstances:
          circumstances.trim() || undefined,

        evidence: evidence || undefined,

        acceptedDeclaration: accepted,
      })

      setSubmittedClaim(claim)

      window.scrollTo({
        top: 0,
        behavior: 'smooth',
      })

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Không thể gửi yêu cầu nhận đồ.'
      )
    }
  }

  // ================= REPORT NOT FOUND =================

  if (!report) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-8">

        <div className="rounded-xl border border-border bg-white p-8 text-center">

          <SearchX
            size={36}
            className="mx-auto text-primary"
          />

          <h1 className="mt-4 text-xl font-bold">
            Không tìm thấy vật phẩm
          </h1>

          <p className="mt-2 text-sm text-text-secondary">
            Bài đăng không tồn tại hoặc đã bị xóa.
          </p>

          <Link
            to="/found"
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white"
          >
            <ArrowLeft size={16} />
            Quay về danh sách
          </Link>

        </div>
      </main>
    )
  }

  // ================= SUCCESS STATE =================

  if (submittedClaim) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-8">

        <section className="rounded-xl border border-border bg-white p-8 text-center">

          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary-light text-primary">

            <CheckCircle2 size={34} />

          </div>

          <h1 className="mt-4 text-2xl font-bold">
            Gửi yêu cầu thành công!
          </h1>

          <p className="mt-2 text-sm text-text-secondary">
            Yêu cầu thử nghiệm của bạn đã được tạo.
            Hãy chờ người nhặt xét duyệt thông tin
            xác minh quyền sở hữu.
          </p>

          <div className="mt-5 rounded-lg border border-border bg-background p-4 text-left">

            <p className="text-xs text-text-secondary">
              Vật phẩm
            </p>

            <p className="mt-1 text-sm font-semibold">
              {report.title}
            </p>

            <p className="mt-3 text-xs text-text-secondary">
              Mã yêu cầu
            </p>

            <p className="mt-1 break-all text-xs font-medium">
              {submittedClaim.id}
            </p>

            <div className="mt-4 flex items-center justify-between gap-2 border-t border-border pt-3">

              <span className="text-sm font-medium">
                Trạng thái
              </span>

              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700">

                <Clock3 size={14} />
                Chờ xét duyệt

              </span>

            </div>

          </div>
          <Link
  to="/claims"
  className="mt-5 block rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-dark"
>
  Theo dõi yêu cầu của tôi
</Link>
          <Link
            to={`/reports/${report.id}`}
            className="mt-5 inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark"
          >
            Quay về chi tiết vật phẩm
          </Link>

          <p className="mt-4 text-xs text-text-muted">
            Chế độ thử nghiệm · Chưa gửi dữ liệu lên AWS
          </p>

        </section>

      </main>
    )
  }

  // ================= ACCESS VALIDATION =================

  if (
    !user ||
    report.type !== 'FOUND' ||
    isOwner ||
    alreadyClaimed ||
    report.status === 'COMPLETED' ||
    hasApprovedClaim(report.id)
  ) {
    const message =
      !user
        ? 'Bạn cần đăng nhập trước khi gửi yêu cầu.'
        : isOwner
          ? 'Bạn không thể yêu cầu nhận đồ từ bài đăng của chính mình.'
          : report.type !== 'FOUND'
            ? 'Chỉ có thể yêu cầu nhận đồ đối với bài FOUND.'
            : report.status === 'COMPLETED'
              ? 'Vật phẩm đã được bàn giao thành công.'
              : alreadyClaimed
                ? 'Bạn đã có yêu cầu nhận vật phẩm này.'
                : 'Vật phẩm đã có người được chấp thuận nhận đồ.'
    return (
      <main className="mx-auto max-w-3xl px-4 py-8">

        <section className="rounded-xl border border-border bg-white p-8 text-center">

          <ShieldCheck
            size={38}
            className="mx-auto text-primary"
          />

          <h1 className="mt-4 text-xl font-bold">
            Không thể gửi yêu cầu
          </h1>

          <p className="mt-2 text-sm text-text-secondary">
            {message}
          </p>

          <Link
            to={`/reports/${report.id}`}
            className="mt-5 inline-flex rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white"
          >
            Quay lại vật phẩm
          </Link>

        </section>
      </main>
    )
  }

  // ================= CLAIM FORM =================

  return (
    <main className="bg-background">

      <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6">

        {/* Back button */}

        <Link
          to={`/reports/${report.id}`}
          className="inline-flex items-center gap-2 text-xs font-semibold text-primary hover:underline"
        >
          <ArrowLeft size={16} />
          Quay lại chi tiết vật phẩm
        </Link>

        {/* Header */}

        <section className="mt-4 flex items-start gap-3">

          <div className="rounded-xl bg-primary-light p-3 text-primary">
            <ShieldCheck size={26} />
          </div>

          <div>

            <h1 className="text-2xl font-bold tracking-tight">
              Yêu cầu nhận lại đồ
            </h1>

            <p className="mt-1 text-sm text-text-secondary">
              Cung cấp thông tin để xác minh
              quyền sở hữu vật phẩm.
            </p>

          </div>

        </section>

        {/* Report summary */}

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

            <span className="rounded-full bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-700">
              FOUND · Đang tìm chủ
            </span>

            <h2 className="mt-2 break-words text-base font-semibold">
              {report.title}
            </h2>

            <p className="mt-1 flex items-center gap-1 text-xs text-text-secondary">
              <MapPin size={13} />
              {report.location}
            </p>

          </div>

        </section>

        {/* ================= QUESTIONS ================= */}

        <form
          onSubmit={handleSubmit}
          className="mt-5 space-y-5 rounded-xl border border-border bg-white p-4 sm:p-5"
        >

          <div className="border-b border-border pb-3">

            <h2 className="text-base font-semibold">
              Thông tin xác minh
            </h2>

            <p className="mt-1 text-xs text-text-secondary">
              Các trường có dấu * là bắt buộc.
            </p>

          </div>

          {/* Question 1 */}

          <label className="block text-sm font-medium">

            1. Vật phẩm của bạn có những đặc điểm gì?

            <span className="ml-1 text-lost">*</span>

            <textarea
              required
              rows={3}
              maxLength={1000}
              value={itemFeatures}
              onChange={(e) =>
                setItemFeatures(e.target.value)
              }
              placeholder="Màu sắc, kích thước, thương hiệu, chất liệu..."
              className={`${inputClass} resize-y`}
            />

            <span className="mt-1 block text-right text-xs font-normal text-text-muted">
              {itemFeatures.length}/1000
            </span>

          </label>

          {/* Question 2 */}

          <label className="block text-sm font-medium">

            2. Vật phẩm có đặc điểm nhận dạng riêng nào không?

            <span className="ml-1 text-lost">*</span>

            <textarea
              required
              rows={3}
              maxLength={1000}
              value={uniqueFeatures}
              onChange={(e) =>
                setUniqueFeatures(e.target.value)
              }
              placeholder="Vết trầy xước, sticker, ký hiệu, đồ vật bên trong..."
              className={`${inputClass} resize-y`}
            />

            <span className="mt-1 block text-xs font-normal leading-relaxed text-text-secondary">
              Nếu không nhớ, hãy ghi rõ và bổ sung
              bằng chứng khác nếu có.
            </span>

          </label>

          {/* Question 3 */}

          <section>

            <h3 className="text-sm font-medium">
              3. Bạn làm mất vật phẩm vào thời gian nào?
            </h3>

            <div className="mt-3 grid gap-3 sm:grid-cols-2">

              <label className="block text-xs font-medium text-text-secondary">

                Ngày mất

                <input
                  type="date"
                  max={getToday()}
                  value={lostDate}
                  onChange={(e) =>
                    setLostDate(e.target.value)
                  }
                  className={inputClass}
                />

              </label>

              <label className="block text-xs font-medium text-text-secondary">

                Thời gian ước tính

                <input
                  type="text"
                  maxLength={100}
                  value={estimatedTime}
                  onChange={(e) =>
                    setEstimatedTime(e.target.value)
                  }
                  placeholder="VD: 10h - 12h"
                  className={inputClass}
                />

              </label>

            </div>

            <p className="mt-2 text-xs text-text-muted">
              Có thể để trống nếu không nhớ chính xác.
            </p>

          </section>

          {/* Question 4 */}

          <label className="block text-sm font-medium">

            4. Bạn làm mất hoặc nhìn thấy vật phẩm lần cuối ở đâu?

            <span className="ml-1 text-lost">*</span>

            <select
              required
              value={lastSeenLocation}
              onChange={(e) =>
                setLastSeenLocation(e.target.value)
              }
              className={inputClass}
            >

              <option value="">
                Chọn khu vực
              </option>

              {CAMPUS_LOCATIONS.map((location) => (

                <option
                  key={location}
                  value={location}
                >
                  {location}
                </option>

              ))}

            </select>

          </label>

          {/* Question 5 */}

          <label className="block text-sm font-medium">

            5. Bạn phát hiện mất vật phẩm trong hoàn cảnh nào?

            <textarea
              rows={3}
              maxLength={1000}
              value={circumstances}
              onChange={(e) =>
                setCircumstances(e.target.value)
              }
              placeholder="Mô tả hoạt động trước khi phát hiện mất đồ..."
              className={`${inputClass} resize-y`}
            />

            <span className="mt-1 block text-right text-xs font-normal text-text-muted">
              {circumstances.length}/1000
            </span>

          </label>

          {/* Question 6 */}

          <section>

            <h3 className="text-sm font-medium">
              6. Bạn có hình ảnh hoặc bằng chứng sở hữu không?
            </h3>

            <p className="mt-1 text-xs text-text-secondary">
              Ảnh vật phẩm trước khi mất, hóa đơn
              đã che thông tin nhạy cảm hoặc
              bằng chứng liên quan.
            </p>

            <input
              id="claim-evidence"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleEvidenceChange}
              className="peer sr-only"
            />

            {!evidence ? (

              <label
                htmlFor="claim-evidence"
                className="mt-3 flex min-h-28 cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-primary/30 bg-background p-4 text-center transition hover:border-primary hover:bg-primary-light peer-focus-visible:ring-2 peer-focus-visible:ring-primary"
              >

                <ImagePlus
                  size={26}
                  className="text-primary"
                />

                <span className="mt-2 text-sm font-semibold text-primary">
                  Tải lên bằng chứng
                </span>

                <span className="mt-1 text-xs text-text-secondary">
                  JPG, PNG, WebP · Tối đa 5 MB
                </span>

                <span className="mt-1 text-xs text-text-muted">
                  Không bắt buộc
                </span>

              </label>

            ) : (

              <div className="mt-3 flex items-center gap-3 rounded-lg border border-border bg-background p-3">

                <div className="rounded-lg bg-primary-light p-2.5 text-primary">

                  <ImagePlus size={22} />

                </div>

                <div className="min-w-0 flex-1">

                  <p className="truncate text-sm font-semibold">
                    {evidence.name}
                  </p>

                  <p className="mt-1 text-xs text-text-secondary">
                    {(evidence.size / 1024).toFixed(1)} KB
                  </p>

                  <label
                    htmlFor="claim-evidence"
                    className="mt-1 inline-block cursor-pointer text-xs font-semibold text-primary hover:underline"
                  >
                    Thay đổi hình ảnh
                  </label>

                </div>

                <button
                  type="button"
                  onClick={removeEvidence}
                  aria-label="Xóa bằng chứng"
                  className="rounded-lg p-2 text-red-600 hover:bg-red-50"
                >
                  <X size={18} />
                </button>

              </div>

            )}

            {imageError && (

              <div className="mt-2 flex items-center justify-between gap-2">

                <p
                  role="alert"
                  className="text-xs text-red-600"
                >
                  {imageError}
                </p>

                <button
                  type="button"
                  onClick={removeEvidence}
                  className="text-xs font-medium text-primary hover:underline"
                >
                  Bỏ qua ảnh
                </button>

              </div>

            )}

          </section>

          {/* ================= PRIVACY NOTICE ================= */}

          <section className="flex items-start gap-3 rounded-lg border border-primary/10 bg-primary-light p-3">

            <Lock
              size={18}
              className="mt-0.5 shrink-0 text-primary"
            />

            <div>

              <h3 className="text-xs font-semibold text-primary-dark">
                Bảo mật thông tin xác minh
              </h3>

              <p className="mt-1 text-xs leading-relaxed text-text-secondary">
                Các câu trả lời không được hiển thị
                công khai trên bài đăng. Khi tích hợp
                backend, chỉ những người được cấp
                quyền mới có thể truy cập.
              </p>

            </div>

          </section>

          {/* ================= DECLARATION ================= */}

          <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-border p-3">

            <input
              type="checkbox"
              required
              checked={accepted}
              onChange={(e) =>
                setAccepted(e.target.checked)
              }
              className="mt-0.5 h-4 w-4 shrink-0 accent-primary"
            />

            <span className="text-xs leading-relaxed text-text-secondary">

              Tôi xác nhận những thông tin trên
              là trung thực và có cơ sở để tin
              rằng đây là vật phẩm của mình.

              <span className="ml-1 text-lost">*</span>

            </span>

          </label>

          {/* Error */}

          {error && (

            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700"
            >

              <CircleAlert
                size={17}
                className="mt-0.5 shrink-0"
              />

              {error}

            </div>

          )}

          {/* ================= ACTIONS ================= */}

          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border pt-4">

            <Link
              to={`/reports/${report.id}`}
              className="rounded-lg border border-border px-5 py-2.5 text-sm font-medium text-text-secondary hover:bg-background"
            >
              Hủy
            </Link>

            <button
              type="submit"
              disabled={!isValid || !!imageError}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-50"
            >

              <Send size={16} />

              Gửi yêu cầu nhận đồ

            </button>

          </div>

        </form>

        <p className="mt-4 text-center text-xs text-text-muted">
          LostLink · Chế độ thử nghiệm
        </p>

      </div>
    </main>
  )
}
