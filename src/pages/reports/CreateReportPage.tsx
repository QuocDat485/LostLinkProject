
import { useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'

import {
  Link,
  useNavigate,
  useSearchParams,
} from 'react-router-dom'

import {
  ArrowLeft,
  Search,
  PackageCheck,
  ImagePlus,
  X,
  ShieldCheck,
  Sparkles,
  Send,
  CircleAlert,
  LoaderCircle,
} from 'lucide-react'

import { useAuth } from '../../context/auth-context'

import {
  REPORT_CATEGORIES,
  CAMPUS_LOCATIONS,
} from '../../constants/report'

import { useCreateReport } from '../../hooks/useBackend'

import type {
  ReportType,
  ReportCategory,
} from '../../types/report'

const MAX_IMAGE_SIZE = 5 * 1024 * 1024

const ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
]

const inputClass =
  'mt-1.5 w-full rounded-lg border border-border bg-white px-3 py-2.5 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/10'

function getToday() {
  const now = new Date()

  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

function readImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()

    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result)
      } else {
        reject(new Error('Không thể đọc hình ảnh.'))
      }
    }

    reader.onerror = () => {
      reject(new Error('Không thể đọc hình ảnh.'))
    }

    reader.readAsDataURL(file)
  })
}

export default function CreateReportPage() {
  const navigate = useNavigate()
  const createReportMutation = useCreateReport()
  const { user } = useAuth()

  const [searchParams, setSearchParams] =
    useSearchParams()

  const type: ReportType =
    searchParams.get('type') === 'FOUND'
      ? 'FOUND'
      : 'LOST'

  const isLost = type === 'LOST'

  const [title, setTitle] = useState('')

  const [category, setCategory] =
    useState<ReportCategory | ''>('')

  const [location, setLocation] = useState('')
  const [occurredDate, setOccurredDate] = useState('')
  const [description, setDescription] = useState('')

  const [imageUrl, setImageUrl] = useState('')
  const [imageName, setImageName] = useState('')

  const [readingImage, setReadingImage] =
    useState(false)

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [imageError, setImageError] = useState('')

  const isValid =
    title.trim().length > 0 &&
    category !== '' &&
    location !== '' &&
    occurredDate !== '' &&
    occurredDate <= getToday() &&
    description.trim().length > 0

  function changeType(newType: ReportType) {
    setSearchParams(
      { type: newType },
      { replace: true }
    )
  }

  async function handleImageChange(
    e: ChangeEvent<HTMLInputElement>
  ) {
    const file = e.currentTarget.files?.[0]

    e.currentTarget.value = ''

    if (!file) return

    setImageError('')

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setImageError(
        'Chỉ hỗ trợ ảnh JPG, PNG và WebP.'
      )
      return
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setImageError(
        'Hình ảnh không được vượt quá 5 MB.'
      )
      return
    }

    setReadingImage(true)

    try {
      const preview = await readImage(file)

      setImageUrl(preview)
      setImageName(file.name)
    } catch {
      setImageError('Không thể đọc hình ảnh.')
    } finally {
      setReadingImage(false)
    }
  }

  function removeImage() {
    setImageUrl('')
    setImageName('')
    setImageError('')
  }

  async function handleSubmit(
    e: FormEvent<HTMLFormElement>
  ) {
    e.preventDefault()
    setError('')

    if (loading || readingImage || createReportMutation.isPending) return

    if (!isValid || !category) {
      setError(
        'Vui lòng điền đầy đủ thông tin hợp lệ.'
      )
      return
    }

    if (!user) {
      setError('Vui lòng đăng nhập trước khi đăng bài.')
      return
    }

    setLoading(true)

    try {
      await createReportMutation.mutateAsync({
        type,
        title: title.trim(),
        category,
        location,
        occurredDate,
        description: description.trim(),
        imageUrl: imageUrl || undefined,
        ownerId: user.userId,
      })

      navigate(
        isLost ? '/lost' : '/found',
        { replace: true }
      )
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Đăng bài thất bại.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="bg-background">
      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">

        {/* Header */}
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
        >
          <ArrowLeft size={16} />
          Quay về trang chủ
        </Link>

        <h1 className="mt-4 text-2xl font-bold tracking-tight">
          Đăng bài vật phẩm
        </h1>

        <p className="mt-1.5 text-sm text-text-secondary">
          Cung cấp thông tin để LostLink hỗ trợ
          tìm kiếm vật phẩm.
        </p>

        <form
          onSubmit={handleSubmit}
          className="mt-5 space-y-5"
        >

          {/* ================= REPORT TYPE ================= */}

          <section className="rounded-xl border border-border bg-white p-4">

            <h2 className="mb-3 text-sm font-semibold">
              Bạn muốn đăng loại bài nào?
            </h2>

            <div className="grid gap-3 sm:grid-cols-2">

              <button
                type="button"
                aria-pressed={isLost}
                onClick={() => changeType('LOST')}
                className={`flex items-center gap-3 rounded-xl border p-4 text-left transition ${
                  isLost
                    ? 'border-primary bg-primary-light'
                    : 'border-border hover:bg-background'
                }`}
              >
                <div className="rounded-lg bg-red-50 p-3 text-red-600">
                  <Search size={22} />
                </div>

                <div className="flex-1">
                  <p className="text-sm font-semibold">
                    Báo mất đồ
                  </p>
                  <p className="mt-1 text-xs text-text-secondary">
                    Tôi đang tìm vật phẩm.
                  </p>
                </div>

                <span
                  className={`h-4 w-4 rounded-full border ${
                    isLost
                      ? 'border-4 border-primary bg-white'
                      : 'border-border'
                  }`}
                />
              </button>

              <button
                type="button"
                aria-pressed={!isLost}
                onClick={() => changeType('FOUND')}
                className={`flex items-center gap-3 rounded-xl border p-4 text-left transition ${
                  !isLost
                    ? 'border-primary bg-primary-light'
                    : 'border-border hover:bg-background'
                }`}
              >
                <div className="rounded-lg bg-emerald-50 p-3 text-emerald-700">
                  <PackageCheck size={22} />
                </div>

                <div className="flex-1">
                  <p className="text-sm font-semibold">
                    Báo nhặt được đồ
                  </p>
                  <p className="mt-1 text-xs text-text-secondary">
                    Tôi đang tìm chủ sở hữu.
                  </p>
                </div>

                <span
                  className={`h-4 w-4 rounded-full border ${
                    !isLost
                      ? 'border-4 border-primary bg-white'
                      : 'border-border'
                  }`}
                />
              </button>

            </div>
          </section>

          {/* ================= MAIN CONTENT ================= */}

          <div className="grid items-start gap-5 lg:grid-cols-[1.4fr_1fr]">

            {/* Item information */}
            <section className="space-y-4 rounded-xl border border-border bg-white p-5">

              <h2 className="border-b border-border pb-3 text-base font-semibold">
                Thông tin vật phẩm
              </h2>

              {/* Item name */}
              <label className="block text-sm font-medium">
                Tên vật phẩm
                <span className="ml-1 text-lost">*</span>

                <input
                  required
                  maxLength={100}
                  value={title}
                  onChange={(e) =>
                    setTitle(e.target.value)
                  }
                  placeholder="VD: Ví da màu đen"
                  className={inputClass}
                />
              </label>

              {/* Category */}
              <label className="block text-sm font-medium">
                Danh mục
                <span className="ml-1 text-lost">*</span>

                <select
                  required
                  value={category}
                  onChange={(e) =>
                    setCategory(
                      e.target.value as ReportCategory | ''
                    )
                  }
                  className={inputClass}
                >
                  <option value="">
                    Chọn danh mục
                  </option>

                  {REPORT_CATEGORIES.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>

              {/* Location */}
              <label className="block text-sm font-medium">
                Khu vực
                <span className="ml-1 text-lost">*</span>

                <select
                  required
                  value={location}
                  onChange={(e) =>
                    setLocation(e.target.value)
                  }
                  className={inputClass}
                >
                  <option value="">
                    Chọn khu vực
                  </option>

                  {CAMPUS_LOCATIONS.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>

              {/* Date */}
              <label className="block text-sm font-medium">
                {isLost
                  ? 'Ngày mất'
                  : 'Ngày nhặt được'}

                <span className="ml-1 text-lost">*</span>

                <input
                  type="date"
                  required
                  max={getToday()}
                  value={occurredDate}
                  onChange={(e) =>
                    setOccurredDate(e.target.value)
                  }
                  className={inputClass}
                />
              </label>

              {/* Description */}
              <label className="block text-sm font-medium">
                Mô tả vật phẩm
                <span className="ml-1 text-lost">*</span>

                <textarea
                  required
                  rows={4}
                  maxLength={1000}
                  value={description}
                  onChange={(e) =>
                    setDescription(e.target.value)
                  }
                  placeholder="Mô tả màu sắc, kích thước, thương hiệu và thông tin nhận dạng chung..."
                  className={`${inputClass} resize-y`}
                />

                <span className="mt-1 block text-right text-xs font-normal text-text-muted">
                  {description.length}/1000
                </span>
              </label>

            </section>

            {/* ================= IMAGE UPLOAD ================= */}

            <div className="space-y-4">

              <section className="rounded-xl border border-border bg-white p-4">

                <h2 className="text-base font-semibold">
                  Hình ảnh vật phẩm
                </h2>

                <p className="mt-1 text-xs text-text-secondary">
                  Thêm ảnh để hỗ trợ nhận diện vật phẩm.
                </p>

                <input
                  id="report-image"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  disabled={readingImage || loading}
                  onChange={handleImageChange}
                  className="peer sr-only"
                />

                {!imageUrl ? (
                  <label
                    htmlFor="report-image"
                    className="mt-4 flex min-h-40 cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-primary/30 bg-background p-4 text-center transition hover:border-primary hover:bg-primary-light peer-focus-visible:ring-2 peer-focus-visible:ring-primary"
                  >
                    {readingImage ? (
                      <LoaderCircle
                        size={28}
                        className="animate-spin text-primary"
                      />
                    ) : (
                      <ImagePlus
                        size={30}
                        className="text-primary"
                      />
                    )}

                    <p className="mt-3 text-sm font-semibold text-primary">
                      {readingImage
                        ? 'Đang đọc ảnh...'
                        : 'Chọn ảnh vật phẩm'}
                    </p>

                    <p className="mt-1 text-xs text-text-secondary">
                      JPG, PNG, WebP
                    </p>

                    <p className="mt-1 text-xs text-text-muted">
                      Tối đa 5 MB
                    </p>
                  </label>
                ) : (
                  <div className="mt-4">

                    <div className="relative overflow-hidden rounded-xl border border-border bg-background">

                      <img
                        src={imageUrl}
                        alt="Ảnh xem trước vật phẩm"
                        className="h-52 w-full object-contain"
                      />

                      <button
                        type="button"
                        aria-label="Xóa hình ảnh"
                        onClick={removeImage}
                        className="absolute right-2 top-2 rounded-lg bg-white p-2 text-red-600 shadow-sm hover:bg-red-50"
                      >
                        <X size={17} />
                      </button>

                    </div>

                    <p className="mt-2 truncate text-xs text-text-secondary">
                      {imageName}
                    </p>

                    <label
                      htmlFor="report-image"
                      className="mt-3 block cursor-pointer rounded-lg border border-border px-3 py-2 text-center text-sm font-medium text-primary hover:bg-primary-light"
                    >
                      Thay đổi hình ảnh
                    </label>

                  </div>
                )}

                {imageError && (
                  <p
                    role="alert"
                    className="mt-3 text-xs text-red-600"
                  >
                    {imageError}
                  </p>
                )}

                <p className="mt-3 text-xs text-text-muted">
                  Hình ảnh không bắt buộc.
                </p>

              </section>

              {/* Privacy notice */}
              <section className="rounded-xl border border-border bg-white p-4">

                <div className="flex items-start gap-3">

                  <ShieldCheck
                    size={22}
                    className="shrink-0 text-primary"
                  />

                  <div>
                    <h3 className="text-sm font-semibold">
                      Bảo vệ thông tin cá nhân
                    </h3>

                    <p className="mt-2 text-xs leading-relaxed text-text-secondary">
                      Không đăng ảnh giấy tờ có thông tin
                      nhạy cảm chưa được che. Không công khai
                      các đặc điểm bí mật dùng để xác minh
                      quyền sở hữu.
                    </p>
                  </div>

                </div>

              </section>

              {/* AI notice */}
              <section className="rounded-xl border border-primary/10 bg-primary-light p-4">

                <div className="flex items-start gap-3">

                  <Sparkles
                    size={22}
                    className="shrink-0 text-primary"
                  />

                  <div>
                    <h3 className="text-sm font-semibold text-primary-dark">
                      AI Matching
                    </h3>

                    <p className="mt-2 text-xs leading-relaxed text-text-secondary">
                      Hình ảnh và mô tả sẽ được sử dụng
                      để tìm kiếm vật phẩm tương đồng
                      sau khi tích hợp backend.
                    </p>
                  </div>

                </div>
              </section>

            </div>
          </div>

          {/* Error */}
          {error && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700"
            >
              <CircleAlert
                size={18}
                className="shrink-0"
              />
              {error}
            </div>
          )}

          {/* ================= ACTIONS ================= */}

          <div className="flex items-center justify-end gap-3 rounded-xl border border-border bg-white p-4">

            <Link
              to="/"
              className="rounded-lg border border-border px-5 py-2.5 text-sm font-medium text-text-secondary hover:bg-background"
            >
              Hủy
            </Link>

            <button
              type="submit"
              disabled={
                !isValid ||
                loading || createReportMutation.isPending ||
                readingImage
              }
              className="flex items-center justify-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? (
                <LoaderCircle
                  size={17}
                  className="animate-spin"
                />
              ) : (
                <Send size={16} />
              )}

              {loading
                ? 'Đang đăng bài...'
                : 'Đăng bài'}
            </button>

          </div>

          <p className="text-center text-xs text-text-muted">
            Chế độ thử nghiệm · Mock Data
          </p>

        </form>
      </div>
    </main>
  )
}
