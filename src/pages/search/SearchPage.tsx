
import { useEffect, useState } from 'react'

import type {
  ChangeEvent,
  FormEvent,
} from 'react'

import {
  Link,
  useSearchParams,
} from 'react-router-dom'

import {
  Search,
  Sparkles,
  ImagePlus,
  FileText,
  ScanSearch,
  X,
  Info,
  SearchX,
  ArrowLeft,
} from 'lucide-react'

import ReportCard from '../../components/common/ReportCard'

import {
  searchReports,
  getSearchImage,
  clearSearchImage,
} from '../../services/searchService'

import type {
  SearchMode,
  SearchFilter,
} from '../../services/searchService'

import type { Report } from '../../types/report'

const MAX_IMAGE_SIZE = 5 * 1024 * 1024

const ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
]

const searchModes = [
  {
    value: 'text',
    label: 'Văn bản',
    description: 'Tìm bằng mô tả',
    icon: FileText,
  },
  {
    value: 'image',
    label: 'Hình ảnh',
    description: 'Tìm bằng ảnh',
    icon: ImagePlus,
  },
  {
    value: 'combined',
    label: 'Kết hợp',
    description: 'Văn bản và hình ảnh',
    icon: ScanSearch,
  },
] as const

const reportTypes = [
  { value: 'ALL', label: 'Tất cả' },
  { value: 'LOST', label: 'Đồ bị mất' },
  { value: 'FOUND', label: 'Đồ nhặt được' },
] as const

export default function SearchPage() {
  const [searchParams] = useSearchParams()

  const [query, setQuery] = useState(
    searchParams.get('q') || ''
  )

  const [image, setImage] = useState<File | null>(
    () => getSearchImage()
  )

  const [mode, setMode] = useState<SearchMode>(
    () =>
      getSearchImage()
        ? searchParams.get('q')?.trim()
          ? 'combined'
          : 'image'
        : 'text'
  )

  const [preview, setPreview] = useState<{
    file: File
    url: string
  } | null>(null)

  const [reportType, setReportType] =
    useState<SearchFilter>('ALL')

  const [error, setError] = useState('')

  const [results, setResults] = useState<
    Report[] | null
  >(null)

  const [notice, setNotice] = useState('')

  // Xóa ảnh trung chuyển sau khi nhận từ HomePage
  useEffect(() => {
    clearSearchImage()
  }, [])

  // Tạo preview ảnh
  useEffect(() => {
    if (!image) return

    const reader = new FileReader()

    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPreview({
          file: image,
          url: reader.result,
        })
      }
    }

    reader.onerror = () => {
      setError('Không thể đọc hình ảnh.')
    }

    reader.readAsDataURL(image)

    return () => {
      reader.onload = null
      reader.onerror = null

      if (reader.readyState === FileReader.LOADING) {
        reader.abort()
      }
    }
  }, [image])

  const previewUrl =
    preview?.file === image
      ? preview?.url || ''
      : ''

  const canSearch =
    mode === 'text'
      ? query.trim().length > 0
      : mode === 'image'
        ? image !== null
        : query.trim().length > 0 && image !== null

  function resetResults() {
    setResults(null)
    setNotice('')
    setError('')
  }

  function changeMode(newMode: SearchMode) {
    setMode(newMode)
    resetResults()
  }

  function handleImageChange(
    e: ChangeEvent<HTMLInputElement>
  ) {
    const file = e.currentTarget.files?.[0]

    e.currentTarget.value = ''

    if (!file) return

    resetResults()
    setImage(null)
    setPreview(null)

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setError('Chỉ hỗ trợ ảnh JPG, PNG và WebP.')
      return
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setError('Ảnh không được vượt quá 5 MB.')
      return
    }

    setImage(file)
  }

  function removeImage() {
    setImage(null)
    setPreview(null)
    resetResults()
  }

  function handleSearch(
    e: FormEvent<HTMLFormElement>
  ) {
    e.preventDefault()
    resetResults()

    if (!canSearch) {
      setError('Vui lòng cung cấp đủ dữ liệu tìm kiếm.')
      return
    }

    if (mode === 'image') {
      setNotice(
        'Ảnh đã sẵn sàng. Tính năng tìm kiếm bằng hình ảnh đang chờ tích hợp AI Backend.'
      )
      return
    }

    const data = searchReports(query, reportType)

    setResults(data)

    if (mode === 'combined') {
      setNotice(
        'Hiện tại kết quả chỉ dựa trên văn bản. Hình ảnh chưa được phân tích bởi AI.'
      )
    }
  }

  function resetSearch() {
    setQuery('')
    setReportType('ALL')
    setImage(null)
    setPreview(null)
    resetResults()
  }

  return (
    <main className="bg-background">
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">

        {/* Breadcrumb */}
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs font-medium text-primary hover:underline"
        >
          <ArrowLeft size={15} />
          Quay về trang chủ
        </Link>

        {/* ================= HEADER ================= */}

        <section className="mt-4 rounded-2xl border border-primary/10 bg-primary-light p-5 sm:p-6">

          <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-primary">
            <Sparkles size={16} />
            MULTIMODAL SEARCH
          </div>

          <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
            Tìm kiếm thông minh
          </h1>

          <p className="mt-2 text-sm text-text-secondary">
            Tìm lại vật phẩm bằng hình ảnh,
            văn bản hoặc kết hợp cả hai.
          </p>

        </section>

        {/* ================= SEARCH FORM ================= */}

        <form
          onSubmit={handleSearch}
          className="mt-5 space-y-5 rounded-xl border border-border bg-white p-4 sm:p-5"
        >

          {/* Search mode */}
          <section>

            <h2 className="mb-3 text-sm font-semibold">
              Phương thức tìm kiếm
            </h2>

            <div className="grid grid-cols-3 gap-2 sm:gap-3">

              {searchModes.map((item) => {
                const Icon = item.icon
                const active = mode === item.value

                return (
                  <button
                    key={item.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => changeMode(item.value)}
                    className={`flex flex-col items-center gap-2 rounded-xl border p-3 text-center transition ${
                      active
                        ? 'border-primary bg-primary-light'
                        : 'border-border hover:bg-background'
                    }`}
                  >

                    <div className={`rounded-lg p-2 ${
                      active
                        ? 'bg-primary text-white'
                        : 'bg-primary-light text-primary'
                    }`}>

                      <Icon size={21} />

                    </div>

                    <span className="text-sm font-semibold">
                      {item.label}
                    </span>

                    <span className="hidden text-xs text-text-secondary sm:block">
                      {item.description}
                    </span>

                  </button>
                )
              })}

            </div>
          </section>

          {/* ================= TEXT INPUT ================= */}

          {mode !== 'image' && (

            <section>

              <label
                htmlFor="search-description"
                className="block text-sm font-semibold"
              >
                Mô tả vật phẩm
                <span className="ml-1 text-lost">*</span>
              </label>

              <textarea
                id="search-description"
                rows={3}
                maxLength={500}
                required
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  resetResults()
                }}
                placeholder="Ví dụ: Ví da màu đen, có khóa kéo, mất gần thư viện..."
                className="mt-2 w-full resize-y rounded-lg border border-border bg-background/40 px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
              />

              <div className="mt-1 flex flex-wrap justify-between gap-2 text-xs text-text-secondary">

                <span>
                  Có thể tìm kiếm bằng tiếng Việt không dấu.
                </span>

                <span>
                  {query.length}/500
                </span>

              </div>

            </section>

          )}

          {/* ================= IMAGE INPUT ================= */}

          {mode !== 'text' && (

            <section>

              <h2 className="text-sm font-semibold">
                Hình ảnh tham chiếu
                <span className="ml-1 text-lost">*</span>
              </h2>

              <input
                id="search-image"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleImageChange}
                className="peer sr-only"
              />

              {!image ? (

                <label
                  htmlFor="search-image"
                  className="mt-2 flex min-h-32 cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-primary/30 bg-background p-4 text-center transition hover:border-primary hover:bg-primary-light peer-focus-visible:ring-2 peer-focus-visible:ring-primary"
                >

                  <div className="rounded-xl bg-primary-light p-3 text-primary">
                    <ImagePlus size={26} />
                  </div>

                  <span className="mt-2 text-sm font-semibold text-primary">
                    Chọn ảnh tham chiếu
                  </span>

                  <span className="mt-1 text-xs text-text-secondary">
                    JPG, PNG, WebP · Tối đa 5 MB
                  </span>

                </label>

              ) : (

                <div className="mt-2 flex flex-wrap items-center gap-4 rounded-xl border border-border bg-background p-3">

                  {previewUrl ? (

                    <img
                      src={previewUrl}
                      alt="Ảnh tham chiếu"
                      className="h-24 w-24 shrink-0 rounded-lg border border-border bg-white object-contain"
                    />

                  ) : (

                    <div className="flex h-24 w-24 items-center justify-center rounded-lg bg-primary-light text-primary">
                      <ImagePlus size={30} />
                    </div>

                  )}

                  <div className="min-w-0 flex-1">

                    <p className="truncate text-sm font-semibold">
                      {image.name}
                    </p>

                    <p className="mt-1 text-xs text-text-secondary">
                      {(image.size / 1024).toFixed(1)} KB
                    </p>

                    <label
                      htmlFor="search-image"
                      className="mt-2 inline-block cursor-pointer text-xs font-semibold text-primary hover:underline"
                    >
                      Thay đổi ảnh
                    </label>

                  </div>

                  <button
                    type="button"
                    onClick={removeImage}
                    aria-label="Xóa ảnh"
                    className="rounded-lg p-2 text-red-600 hover:bg-red-50"
                  >
                    <X size={18} />
                  </button>

                </div>

              )}

            </section>

          )}

          {/* ================= REPORT TYPE ================= */}

          <section>

            <h2 className="mb-2 text-sm font-semibold">
              Loại vật phẩm cần tìm
            </h2>

            <div className="flex flex-wrap gap-2">

              {reportTypes.map((item) => (

                <button
                  key={item.value}
                  type="button"
                  aria-pressed={reportType === item.value}
                  onClick={() => {
                    setReportType(item.value)
                    resetResults()
                  }}
                  className={`rounded-lg border px-4 py-2 text-xs font-semibold transition ${
                    reportType === item.value
                      ? 'border-primary bg-primary-light text-primary'
                      : 'border-border text-text-secondary hover:bg-background'
                  }`}
                >

                  {item.label}

                </button>

              ))}

            </div>
          </section>

          {/* Error */}
          {error && (
            <p
              role="alert"
              className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
            >
              {error}
            </p>
          )}

          {/* Actions */}
          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border pt-4">

            <button
              type="button"
              onClick={resetSearch}
              className="rounded-lg border border-border px-4 py-2.5 text-sm font-medium text-text-secondary hover:bg-background"
            >
              Làm mới
            </button>

            <button
              type="submit"
              disabled={!canSearch}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Search size={17} />
              Tìm kiếm vật phẩm
            </button>

          </div>

        </form>

        {/* ================= MOCK NOTICE ================= */}

        <div className="mt-4 flex items-start gap-2 rounded-lg border border-primary/10 bg-primary-light p-3">

          <Info
            size={17}
            className="mt-0.5 shrink-0 text-primary"
          />

          <p className="text-xs leading-relaxed text-primary-dark">
            Chế độ thử nghiệm: Tìm kiếm văn bản
            sử dụng mock data. Tìm kiếm bằng hình
            ảnh và AI Matching chưa kết nối backend.
          </p>

        </div>

        {/* ================= SEARCH RESULTS ================= */}

        <section className="mt-7">

          <h2 className="text-xl font-bold">
            Kết quả tìm kiếm
          </h2>

          {notice && (

            <p
              role="status"
              className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800"
            >

              {notice}

            </p>

          )}

          {results === null ? (

            !notice && (
              <div className="mt-4 flex flex-col items-center rounded-xl border border-dashed border-border bg-white p-8 text-center">

                <div className="rounded-xl bg-primary-light p-4 text-primary">
                  <ScanSearch size={32} />
                </div>

                <h3 className="mt-3 text-base font-semibold">
                  Bắt đầu tìm kiếm
                </h3>

                <p className="mt-2 text-sm text-text-secondary">
                  Cung cấp thông tin vật phẩm
                  để bắt đầu tìm kiếm.
                </p>

              </div>
            )

          ) : results.length > 0 ? (

            <>
              <p className="mt-2 text-sm text-text-secondary">

                Tìm thấy{' '}

                <span className="font-semibold text-primary">
                  {results.length}
                </span>

                {' '}vật phẩm phù hợp với văn bản.

              </p>

              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">

                {results.map((report) => (

                  <ReportCard
                    key={report.id}
                    report={report}
                  />

                ))}

              </div>

            </>

          ) : (

            <div className="mt-4 flex flex-col items-center rounded-xl border border-dashed border-border bg-white p-8 text-center">

              <div className="rounded-xl bg-primary-light p-4 text-primary">
                <SearchX size={32} />
              </div>

              <h3 className="mt-3 text-base font-semibold">
                Không tìm thấy vật phẩm
              </h3>

              <p className="mt-2 text-sm text-text-secondary">
                Hãy thử mô tả ngắn hơn hoặc
                thay đổi loại vật phẩm cần tìm.
              </p>

              <button
                type="button"
                onClick={resetSearch}
                className="mt-4 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark"
              >
                Tìm kiếm lại
              </button>

            </div>

          )}

        </section>

      </div>
    </main>
  )
}
