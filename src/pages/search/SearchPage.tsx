import { userErrorMessage } from '../../services/api/apiError'

import { useEffect, useRef, useState } from 'react'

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
  ArrowLeft,
  LoaderCircle,
  SearchX,
  X,
  Info,
  CheckCircle,
} from 'lucide-react'

import type { AISource } from '../../services/aiReportService'

import AISearchResultCard
  from '../../components/common/AISearchResultCard'

import {
  searchAIText,
  searchAIImage,
} from '../../services/aiSearchService'

import type {
  AISearchFilter,
  AISearchResult,
} from '../../services/aiSearchService'

import {
  getSearchImage,
  clearSearchImage,
} from '../../services/aiSearchImage'


// ================= CONFIGURATION =================

type SearchMode = 'text' | 'image' | 'combined'

const MAX_IMAGE_SIZE = 3 * 1024 * 1024

const MAX_QUERY_LENGTH = 300

const ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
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
  {
    value: 'FOUND',
    label: 'Đồ nhặt được',
  },
  {
    value: 'LOST',
    label: 'Đồ bị mất',
  },
] as const


// ================= SEARCH PAGE =================

export default function SearchPage({ source = 'MEM2' }: { source?: AISource }) {

  const [searchParams] = useSearchParams()

  const [query, setQuery] = useState(
    () => (
      searchParams.get('q') || ''
    ).slice(0, MAX_QUERY_LENGTH)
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

  const [reportType, setReportType] =
    useState<AISearchFilter>('FOUND')

  const [preview, setPreview] = useState<{
    file: File
    url: string
  } | null>(null)

  const [loading, setLoading] = useState(false)

  const [error, setError] = useState('')

  const [results, setResults] =
    useState<AISearchResult[] | null>(null)

  const [latency, setLatency] =
    useState<number | null>(null)

  const requestId = useRef(0)
  const requestController = useRef<AbortController | null>(null)

  const submitting = useRef(false)

  const imageInputRef =
    useRef<HTMLInputElement>(null)

  const resultsRef =
    useRef<HTMLElement>(null)


  // ================= INITIALIZATION =================

  useEffect(() => {

    clearSearchImage()

    return () => {

      requestId.current += 1
      requestController.current?.abort()

    }

  }, [])


  // ================= IMAGE PREVIEW =================

  useEffect(() => {

    if (!image) return

    const url = URL.createObjectURL(image)

    setPreview({
      file: image,
      url,
    })

    return () => {
      URL.revokeObjectURL(url)
    }

  }, [image])

  const previewUrl =
    preview?.file === image
      ? preview.url
      : ''


  // ================= SEARCH VALIDATION =================

  const validQuery =
    query.trim().length > 0 &&
    query.trim().length <= MAX_QUERY_LENGTH

  const validImage =
    image !== null &&
    ALLOWED_IMAGE_TYPES.includes(image.type) &&
    image.size > 0 &&
    image.size <= MAX_IMAGE_SIZE

  const canSearch =
    mode === 'text'
      ? validQuery
      : mode === 'image'
        ? validImage
        : validQuery && validImage


  // ================= RESET RESULTS =================

  function resetResults() {

    requestId.current += 1

    setResults(null)

    setError('')

    setLatency(null)

  }


  // ================= CHANGE SEARCH MODE =================

  function changeMode(newMode: SearchMode) {

    if (submitting.current || newMode === mode) return

    if (newMode === 'text') {
      setImage(null)
      setPreview(null)
      clearSearchImage()
      if (imageInputRef.current) {
        imageInputRef.current.value = ''
      }
    }

    setMode(newMode)

    resetResults()

  }


  // ================= HANDLE IMAGE UPLOAD =================

  function handleImageChange(
    e: ChangeEvent<HTMLInputElement>
  ) {

    const file = e.currentTarget.files?.[0]

    e.currentTarget.value = ''

    if (!file || submitting.current) return

    resetResults()

    setImage(null)

    setPreview(null)

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {

      setError(
        'Chỉ hỗ trợ hình ảnh JPG, JPEG và PNG.'
      )

      return

    }

    if (file.size === 0) {

      setError('Hình ảnh không hợp lệ.')

      return

    }

    if (file.size > MAX_IMAGE_SIZE) {

      setError(
        'Dung lượng ảnh không được vượt quá 3 MB.'
      )

      return

    }

    setImage(file)

  }


  // ================= REMOVE IMAGE =================

  function removeImage() {

    if (submitting.current) return

    setImage(null)

    setPreview(null)

    if (imageInputRef.current) {
      imageInputRef.current.value = ''
    }

    resetResults()

  }


  // ================= AI SEARCH =================

  async function handleSearch(
    e: FormEvent<HTMLFormElement>
  ) {

    e.preventDefault()

    if (submitting.current) return

    resetResults()

    if (!canSearch) {

      setError(
        'Vui lòng nhập mô tả hoặc chọn ảnh theo cách tìm kiếm đã chọn.'
      )

      return

    }

    const currentRequest = ++requestId.current
    const controller = new AbortController()
    requestController.current = controller

    submitting.current = true

    setLoading(true)

    const started = performance.now()

    try {

      let data: AISearchResult[]


      // ---------- TEXT SEARCH ----------

      if (mode === 'text') {

        data = await searchAIText(
          query,
          reportType,
          source,
          controller.signal,
        )

      }


      // ---------- IMAGE SEARCH ----------

      else if (mode === 'image' && image) {

        data = await searchAIImage(
          image,
          reportType,
          undefined,
          source,
          controller.signal,
        )

      }


      // ---------- COMBINED SEARCH ----------

      else if (mode === 'combined' && image) {

        data = await searchAIImage(
          image,
          reportType,
          query,
          source,
          controller.signal,
        )

      }

      else {

        throw new Error(
          'Vui lòng chọn hình ảnh tham chiếu.'
        )

      }


      // Ignore outdated requests.

      if (currentRequest !== requestId.current) {
        return
      }

      setResults(data)

      setLatency(
        Math.round(
          performance.now() - started
        )
      )

      resultsRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      })

    } catch (err) {

      if (currentRequest !== requestId.current) {
        return
      }


      setError(
        userErrorMessage(err, 'Chưa thể tìm kiếm vật phẩm. Vui lòng thử lại.')
      )

    } finally {
      if (requestController.current === controller) requestController.current = null
      submitting.current = false

      if (currentRequest === requestId.current) {

        setLoading(false)

      }

    }

  }


  // ================= RESET SEARCH =================

  function resetSearch() {

    if (submitting.current) return

    setQuery('')

    setImage(null)

    setPreview(null)

    setMode('text')

    setReportType('FOUND')

    if (imageInputRef.current) {
      imageInputRef.current.value = ''
    }

    resetResults()

  }


  // ================= UI =================

  return (

    <main className="min-h-screen bg-background">

      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">


        {/* ================= BACK LINK ================= */}

        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm font-medium text-text-secondary transition hover:text-primary"
        >

          <ArrowLeft size={16} />

          Về trang chủ

        </Link>


        {/* ================= PAGE HEADER ================= */}

        <section className="mt-4 overflow-hidden rounded-2xl border border-primary/10 bg-primary-light p-5 sm:p-7">

          <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-primary">

            <Sparkles size={16} />

            TÌM KIẾM BẰNG AI

          </div>

          <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">

            Tìm kiếm thông minh

          </h1>

          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-text-secondary">

            Tìm vật phẩm bằng hình ảnh, mô tả
            hoặc kết hợp cả hai để có kết quả phù hợp hơn.

          </p>

        </section>


        {/* ================= SEARCH FORM ================= */}

        <form
          onSubmit={handleSearch}
          aria-busy={loading}
          className="mt-5 rounded-xl border border-border bg-white p-4 sm:p-6"
        >

          <fieldset
            disabled={loading}
            className="min-w-0 space-y-6"
          >


            {/* ================= SEARCH MODE ================= */}

            <section>

              <h2 className="mb-3 text-sm font-semibold">

                Phương thức tìm kiếm

              </h2>

              <div className="grid grid-cols-3 gap-2 sm:gap-3">

                {searchModes.map(item => {

                  const Icon = item.icon

                  const active = mode === item.value

                  return (

                    <button
                      key={item.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => changeMode(item.value)}
                      className={`flex flex-col items-center gap-2 rounded-xl border p-3 text-center transition sm:p-4 ${
                        active
                          ? 'border-primary bg-primary-light'
                          : 'border-border hover:bg-background'
                      }`}
                    >

                      <div
                        className={`rounded-lg p-2 ${
                          active
                            ? 'bg-primary text-white'
                            : 'bg-primary-light text-primary'
                        }`}
                      >

                        <Icon size={22} />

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
                  htmlFor="ai-query"
                  className="block text-sm font-semibold"
                >

                  Mô tả vật phẩm

                  <span className="ml-1 text-red-500">
                    *
                  </span>

                </label>

                <textarea
                  id="ai-query"
                  rows={3}
                  maxLength={MAX_QUERY_LENGTH}
                  required
                  value={query}
                  onChange={e => {

                    setQuery(e.target.value)

                    resetResults()

                  }}
                  placeholder="Ví dụ: Ví da màu đen, dạng ví gập, có sọc ngang màu nâu..."
                  className="mt-2 w-full resize-y rounded-lg border border-border bg-background/40 px-3 py-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/10"
                />

                <div className="mt-1 flex flex-wrap justify-between gap-2 text-xs text-text-secondary">

                  <span>

                    Mô tả màu sắc, hình dạng và đặc điểm nhận biết.

                  </span>

                  <span>

                    {query.length}/{MAX_QUERY_LENGTH}

                  </span>

                </div>

              </section>

            )}


            {/* ================= IMAGE INPUT ================= */}

            {mode !== 'text' && (

              <section>

                <h2 className="text-sm font-semibold">

                  Hình ảnh tham chiếu

                  <span className="ml-1 text-red-500">
                    *
                  </span>

                </h2>

                <input
                  ref={imageInputRef}
                  id="ai-image"
                  type="file"
                  accept="image/jpeg,image/png"
                  onChange={handleImageChange}
                  className="peer sr-only"
                />


                {/* Empty upload area */}

                {!image ? (

                  <label
                    htmlFor="ai-image"
                    className="mt-3 flex min-h-40 cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-primary/30 bg-background p-5 text-center transition hover:border-primary hover:bg-primary-light peer-focus-visible:ring-2 peer-focus-visible:ring-primary"
                  >

                    <div className="rounded-xl bg-primary-light p-3 text-primary">

                      <ImagePlus size={30} />

                    </div>

                    <span className="mt-3 text-sm font-semibold text-primary">

                      Chọn hình ảnh vật phẩm

                    </span>

                    <span className="mt-1 text-xs text-text-secondary">

                      JPG, JPEG, PNG · Tối đa 3 MB

                    </span>

                  </label>

                ) : (


                  /* Selected image */

                  <div className="mt-3 flex flex-wrap items-center gap-4 rounded-xl border border-primary/15 bg-primary-light/40 p-4">

                    {previewUrl ? (

                      <img
                        src={previewUrl}
                        alt="Ảnh vật phẩm tham chiếu"
                        className="h-28 w-28 shrink-0 rounded-lg border border-border bg-white object-contain"
                      />

                    ) : (

                      <div className="flex h-28 w-28 items-center justify-center rounded-lg bg-primary-light text-primary">

                        <ImagePlus size={32} />

                      </div>

                    )}

                    <div className="min-w-0 flex-1">

                      <div className="flex items-center gap-1.5 text-xs font-semibold text-primary">

                        <CheckCircle size={14} />

                        Đã chọn hình ảnh

                      </div>

                      <p className="mt-2 break-all text-sm font-semibold">

                        {image.name}

                      </p>

                      <p className="mt-1 text-xs text-text-secondary">

                        {(image.size / 1024).toFixed(1)} KB

                      </p>

                      <label
                        htmlFor="ai-image"
                        className="mt-2 inline-block cursor-pointer text-xs font-semibold text-primary hover:underline"
                      >

                        Thay đổi hình ảnh

                      </label>

                    </div>

                    <button
                      type="button"
                      onClick={removeImage}
                      aria-label="Xóa hình ảnh"
                      className="rounded-lg p-2 text-red-600 transition hover:bg-red-50"
                    >

                      <X size={20} />

                    </button>

                  </div>

                )}

                <p className="mt-2 text-xs text-text-secondary">

                  Nên sử dụng hình ảnh rõ nét, thể hiện
                  đầy đủ đặc điểm của vật phẩm.

                </p>

              </section>

            )}


            {/* ================= COMBINED SEARCH INFO ================= */}

            {mode === 'combined' && (

              <div className="flex items-start gap-2 rounded-lg bg-primary-light p-3">

                <Sparkles
                  size={17}
                  className="mt-0.5 shrink-0 text-primary"
                />

                <p className="text-xs leading-relaxed text-primary">

                  Khi có cả ảnh và mô tả, LostLink có thể tìm những vật phẩm gần giống với thông tin bạn cung cấp hơn.

                </p>

              </div>

            )}


            {/* ================= REPORT TYPE ================= */}

            <section>

              <h2 className="mb-3 text-sm font-semibold">

                Loại vật phẩm cần tìm

              </h2>

              <div className="flex flex-wrap gap-2">

                {reportTypes.map(item => (

                  <button
                    key={item.value}
                    type="button"
                    aria-pressed={
                      reportType === item.value
                    }
                    onClick={() => {

                      setReportType(item.value)

                      resetResults()

                    }}
                    className={`rounded-lg border px-4 py-2.5 text-sm font-medium transition ${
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


            {/* ================= ERROR MESSAGE ================= */}

            {error && (

              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
              >

                <Info
                  size={17}
                  className="mt-0.5 shrink-0"
                />

                <span>{error}</span>

              </div>

            )}


            {/* ================= FORM ACTIONS ================= */}

            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border pt-4">

              <button
                type="button"
                onClick={resetSearch}
                disabled={loading}
                className="rounded-lg border border-border px-4 py-2.5 text-sm font-medium text-text-secondary transition hover:bg-background disabled:opacity-50"
              >

                Làm mới

              </button>

              <button
                type="submit"
                disabled={loading || !canSearch}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-50"
              >

                {loading ? (

                  <LoaderCircle
                    size={18}
                    className="animate-spin"
                  />

                ) : (

                  <Search size={18} />

                )}

                {loading
                  ? 'AI đang tìm kiếm...'
                  : 'Tìm kiếm bằng AI'
                }

              </button>

            </div>

          </fieldset>

        </form>


        {/* ================= AI BACKEND STATUS ================= */}

        <div className="mt-4 flex items-start gap-2 rounded-lg border border-primary/10 bg-primary-light p-3">

          <Sparkles
            size={17}
            className="mt-0.5 shrink-0 text-primary"
          />

          <div>

            <p className="text-xs font-semibold text-primary">

              Lưu ý khi xem kết quả

            </p>

            <p className="mt-1 text-xs leading-relaxed text-text-secondary">

              {source === 'MEM2' ? 'Kết quả tìm kiếm từ các bài đăng LostLink.' : 'Kết quả chỉ bao gồm các bài đăng thử nghiệm.'}
              AI chỉ đề xuất vật phẩm tương tự, không xác nhận quyền sở hữu.

            </p>

          </div>

        </div>


        {/* ================= SEARCH RESULTS ================= */}

        <section
          ref={resultsRef}
          aria-busy={loading}
          className="mt-8 scroll-mt-24"
        >

          <div className="flex flex-wrap items-center justify-between gap-3">

            <h2 className="text-xl font-bold">

              Kết quả tìm kiếm

            </h2>

            {latency !== null && (

              <span className="rounded-lg bg-primary-light px-3 py-1.5 text-xs font-medium text-primary">

                Thời gian tìm kiếm: {(latency / 1000).toFixed(1)} giây

              </span>

            )}

          </div>


          {/* ================= LOADING STATE ================= */}

          {loading ? (

            <div
              role="status"
              className="mt-4 flex flex-col items-center rounded-xl border border-border bg-white p-10 text-center"
            >

              <div className="rounded-xl bg-primary-light p-4">

                <LoaderCircle
                  size={36}
                  className="animate-spin text-primary"
                />

              </div>

              <h3 className="mt-4 text-base font-semibold">

                Đang tìm vật phẩm phù hợp

              </h3>

              <p className="mt-2 max-w-sm text-sm text-text-secondary">

                {mode === 'text'
                  ? 'Đang phân tích mô tả và tìm kiếm vật phẩm tương tự.'
                  : mode === 'image'
                    ? 'Đang so sánh ảnh với các vật phẩm đã đăng.'
                    : 'Đang tìm vật phẩm theo ảnh và mô tả của bạn.'
                }

              </p>

            </div>

          ) : error ? (


            /* ================= FAILED STATE ================= */

            <div className="mt-4 rounded-xl border border-border bg-white p-6 text-center">

              <Info
                size={30}
                className="mx-auto text-text-secondary"
              />

              <p className="mt-3 text-sm font-semibold">

                Chưa thể hoàn thành tìm kiếm

              </p>

              <p className="mt-2 text-sm text-text-secondary">

                Kiểm tra thông báo lỗi phía trên và thử lại.

              </p>

            </div>

          ) : results === null ? (


            /* ================= INITIAL STATE ================= */

            <div className="mt-4 flex flex-col items-center rounded-xl border border-dashed border-border bg-white p-10 text-center">

              <div className="rounded-xl bg-primary-light p-4 text-primary">

                <ScanSearch size={36} />

              </div>

              <h3 className="mt-4 text-base font-semibold">

                Bắt đầu tìm kiếm vật phẩm

              </h3>

              <p className="mt-2 max-w-sm text-sm text-text-secondary">

                Cung cấp mô tả hoặc hình ảnh để AI hỗ trợ
                tìm kiếm những vật phẩm phù hợp.

              </p>

            </div>

          ) : results.length === 0 ? (


            /* ================= EMPTY STATE ================= */

            <div className="mt-4 flex flex-col items-center rounded-xl border border-dashed border-border bg-white p-10 text-center">

              <div className="rounded-xl bg-primary-light p-4 text-primary">

                <SearchX size={36} />

              </div>

              <h3 className="mt-4 text-base font-semibold">

                Không tìm thấy vật phẩm phù hợp

              </h3>

              <p className="mt-2 max-w-sm text-sm text-text-secondary">

                Hãy thử thay đổi mô tả, sử dụng hình ảnh khác
                hoặc chọn loại vật phẩm khác.

              </p>

              <button
                type="button"
                onClick={resetSearch}
                className="mt-4 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark"
              >

                Tìm kiếm lại

              </button>

            </div>

          ) : (


            /* ================= RESULT LIST ================= */

            <>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">

                <p className="text-sm text-text-secondary">

                  Tìm thấy{' '}

                  <span className="font-bold text-primary">

                    {results.length}

                  </span>

                  {' '}vật phẩm được AI đề xuất.

                </p>

                <span className="text-xs font-medium text-primary">

                  {mode === 'text'
                    ? 'Tìm bằng mô tả'
                    : mode === 'image'
                      ? 'Tìm bằng ảnh'
                      : 'Tìm bằng ảnh và mô tả'
                  }

                </span>

              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">

                {results.map(result => (

                  <AISearchResultCard
                    key={result.report_id}
                    result={result}
                  />

                ))}

              </div>

            </>

          )}

        </section>


        {/* ================= FOOTER NOTE ================= */}

        <div className="mt-8 border-t border-border pt-4 text-center">

          <p className="text-xs text-text-secondary">

            LostLink · Tìm lại đồ thất lạc

          </p>

        </div>

      </div>

    </main>

  )

}
