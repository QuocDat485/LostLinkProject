
import { useRef, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import {
  Search,
  Plus,
  Sparkles,
  ImagePlus,
  Smartphone,
  Wallet,
  FileText,
  Backpack,
  Package,
  ArrowRight,
  ShieldCheck,
  Users,
  X,
  SearchX,
} from 'lucide-react'

import ReportCard from '../../components/common/ReportCard'

import { useMemberReports } from '../../hooks/useMember'
import ErrorState from '../../components/common/ErrorState'
import LoadingState from '../../components/common/LoadingState'
import { useAuth } from '../../context/auth-context'
import { setSearchImage } from '../../services/aiSearchImage'
import { matchesSearch } from '../../utils/search'

import type {
  ReportType,
  ReportCategory,
} from '../../types/report'

const categories = [
  { name: 'Điện tử', icon: Smartphone },
  { name: 'Ví & phụ kiện', icon: Wallet },
  { name: 'Giấy tờ', icon: FileText },
  { name: 'Balo & túi', icon: Backpack },
  { name: 'Khác', icon: Package },
] as const

const filters = [
  { value: 'ALL', label: 'Tất cả' },
  { value: 'LOST', label: 'Đồ bị mất' },
  { value: 'FOUND', label: 'Đồ nhặt được' },
] as const

const ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
]

const MAX_IMAGE_SIZE = 3 * 1024 * 1024

export default function HomePage() {
  const navigate = useNavigate()
  const feed = useMemberReports()
  const { isAuthenticated } = useAuth()

  const [searchQuery, setSearchQuery] = useState('')

  const [selectedCategory, setSelectedCategory] =
    useState<ReportCategory | 'ALL'>('ALL')

  const [selectedType, setSelectedType] =
    useState<ReportType | 'ALL'>('ALL')

  const [selectedImage, setSelectedImage] =
    useState<File | null>(null)

  const [imageError, setImageError] = useState('')

  const fileInputRef = useRef<HTMLInputElement>(null)
  const resultsRef = useRef<HTMLElement>(null)

  // ================= FILTER REPORTS =================

  const filteredReports = feed.data.filter((report) => {
    const searchMatched = matchesSearch(searchQuery, [
      report.title,
      report.description,
      report.category,
      report.location,
    ])

    const categoryMatched =
      selectedCategory === 'ALL' ||
      report.category === selectedCategory ||
      (selectedCategory === 'Khác' && report.category === 'Chìa khóa')

    const typeMatched =
      selectedType === 'ALL' ||
      report.type === selectedType

    return (
      searchMatched &&
      categoryMatched &&
      typeMatched
    )
  })

  // ================= ADVANCED SEARCH =================

  function openAdvancedSearch() {
    if (selectedImage) {
      setSearchImage(selectedImage)
    }

    const params = new URLSearchParams()

    if (searchQuery.trim()) {
      params.set('q', searchQuery.trim())
    }

    const search = params.toString()

    navigate(
      search ? `/search?${search}` : '/search'
    )
  }

  // ================= HANDLE SEARCH =================

  function handleSearch(
    e: FormEvent<HTMLFormElement>
  ) {
    e.preventDefault()

    // Có ảnh: chuyển sang trang Multimodal Search
    if (selectedImage) {
      openAdvancedSearch()
      return
    }

    // Chỉ có văn bản: tìm kiếm tại trang chủ
    resultsRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    })
  }

  // ================= IMAGE UPLOAD =================

  function handleImageChange(
    e: ChangeEvent<HTMLInputElement>
  ) {
    const file = e.currentTarget.files?.[0]

    e.currentTarget.value = ''

    if (!file) return

    setImageError('')
    setSelectedImage(null)

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setImageError(
        'Chỉ hỗ trợ hình ảnh JPG và PNG.'
      )
      return
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setImageError(
        'Dung lượng hình ảnh không được vượt quá 3 MB.'
      )
      return
    }

    setSelectedImage(file)
  }

  function removeImage() {
    setSelectedImage(null)
    setImageError('')

    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  function resetFilters() {
    setSearchQuery('')
    setSelectedCategory('ALL')
    setSelectedType('ALL')
    removeImage()
  }

  const hasFilters =
    searchQuery.trim() !== '' ||
    selectedCategory !== 'ALL' ||
    selectedType !== 'ALL'

  return (
    <main className="bg-background">
      <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:py-6">

        {/* ================= HERO SECTION ================= */}

        <section className="relative overflow-hidden rounded-2xl border border-primary/10 bg-primary-light p-5 md:p-6">

          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-primary/5"
          />

          <div className="relative grid min-w-0 items-center gap-6 lg:grid-cols-[1.2fr_1fr]">

            {/* Hero content */}
            <div className="min-w-0">

              <div className="inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1.5 text-xs font-semibold tracking-wide text-primary">
                <Sparkles size={14} />

                TÌM ĐỒ THẤT LẠC
              </div>

              <h1 className="mt-4 text-3xl font-bold leading-tight tracking-tight text-text-primary sm:text-4xl">
                Tìm lại những gì
                <br />

                <span className="text-primary">
                  bạn đã mất.
                </span>
              </h1>

              <p className="mt-3 max-w-xl text-sm leading-relaxed text-text-secondary">
                Kết nối người mất đồ với người nhặt được
                đồ trong trường đại học, giúp vật phẩm
                trở về đúng chủ sở hữu.
              </p>

              <div className="mt-5 flex flex-wrap gap-3">

                <Link
                  to="/reports/create?type=LOST"
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-dark"
                >
                  <Plus size={17} />
                  Báo mất đồ
                </Link>

                <Link
                  to="/reports/create?type=FOUND"
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-primary/20 bg-white px-4 py-2.5 text-sm font-semibold text-primary transition hover:bg-background"
                >
                  <Plus size={17} />
                  Báo nhặt được đồ
                </Link>

              </div>

              <div className="mt-5 flex flex-wrap gap-x-4 gap-y-2 text-xs font-medium text-primary-dark">

                <span className="flex items-center gap-1.5">
                  <ShieldCheck size={15} />
                  Xác minh quyền sở hữu
                </span>

                <span className="flex items-center gap-1.5">
                  <Users size={15} />
                  Cộng đồng sinh viên
                </span>

              </div>
            </div>

            {/* ================= AI SEARCH PANEL ================= */}

            <div className="relative min-w-0 overflow-hidden rounded-2xl bg-primary-dark p-5 text-white md:p-6">

              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/5"
              />

              <div className="relative">

                <div className="flex items-center gap-2 text-xs font-semibold tracking-widest text-green-200">
                  <Sparkles size={16} />
                  TÌM VẬT PHẨM TƯƠNG TỰ
                </div>

                <h2 className="mt-2 text-2xl font-bold">
                  Tìm kiếm bằng AI
                </h2>

                <p className="mt-2 text-xs leading-relaxed text-green-100 sm:text-sm">
                  Kết hợp hình ảnh và mô tả để tìm
                  những vật phẩm có khả năng trùng khớp.
                </p>

                {/* Multimodal illustration */}
                <div className="my-4 flex items-center justify-center gap-2 sm:gap-4">

                  <div className="rounded-xl bg-white/10 p-2.5 sm:p-3">
                    <ImagePlus size={24} />
                  </div>

                  <Plus
                    size={16}
                    className="shrink-0 text-green-200"
                  />

                  <div className="rounded-xl bg-white/10 p-2.5 sm:p-3">
                    <FileText size={24} />
                  </div>

                  <ArrowRight
                    size={16}
                    className="shrink-0 text-green-200"
                  />

                  <div className="rounded-xl bg-white p-2.5 text-primary sm:p-3">
                    <Sparkles size={24} />
                  </div>

                </div>

                <button
                  type="button"
                  onClick={() =>
                    fileInputRef.current?.click()
                  }
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-primary-dark transition hover:bg-primary-light"
                >
                  <ImagePlus size={17} />
                  Chọn ảnh vật phẩm
                </button>

                <p className="mt-2 text-center text-xs text-green-200">
                  JPG, PNG · Tối đa 3 MB
                </p>

              </div>
            </div>
          </div>
        </section>

        {/* ================= SEARCH BAR ================= */}

        <section className="mt-5">

          <form
            onSubmit={handleSearch}
            className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-white p-2 shadow-sm sm:flex-nowrap"
          >

            <Search
              size={20}
              className="ml-2 shrink-0 text-primary"
            />

            <input
              type="search"
              aria-label="Tìm kiếm vật phẩm"
              value={searchQuery}
              onChange={(e) =>
                setSearchQuery(e.target.value)
              }
              placeholder="Tìm theo tên, mô tả hoặc khu vực..."
              className="min-w-0 flex-1 px-2 py-2 text-sm outline-none placeholder:text-text-muted"
            />

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png"
              onChange={handleImageChange}
              className="hidden"
            />

            <button
              type="button"
              onClick={() =>
                fileInputRef.current?.click()
              }
              aria-label="Chọn ảnh tìm kiếm"
              title="Tìm kiếm bằng hình ảnh"
              className="rounded-lg bg-primary-light p-2.5 text-primary transition hover:bg-primary/15"
            >
              <ImagePlus size={19} />
            </button>

            <button
              type="submit"
              className="rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-dark"
            >
              Tìm kiếm
            </button>

          </form>

          {/* Tìm kiếm nâng cao */}
          <div className="mt-2 flex justify-end">

            <button
              type="button"
              onClick={openAdvancedSearch}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary transition hover:text-primary-dark hover:underline"
            >
              <Sparkles size={14} />
              Tìm kiếm nâng cao bằng AI
              <ArrowRight size={13} />
            </button>

          </div>

          {/* Image error */}
          {imageError && (
            <div
              role="alert"
              className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700"
            >
              {imageError}
            </div>
          )}

          {/* Selected image */}
          {selectedImage && (

            <div className="mt-3 flex items-center gap-3 rounded-lg border border-primary/20 bg-primary-light p-3">

              <div className="rounded-lg bg-white p-2 text-primary">
                <ImagePlus size={21} />
              </div>

              <div className="min-w-0 flex-1">

                <p className="truncate text-sm font-semibold">
                  {selectedImage.name}
                </p>

                <p className="mt-1 text-xs text-text-secondary">
                  {(selectedImage.size / 1024).toFixed(1)} KB
                  {' · '}
                  Ảnh đã được chọn
                </p>

                <p className="mt-1 text-xs text-text-secondary">
                  Nhấn Tìm kiếm để chuyển sang
                  trang tìm kiếm đa phương thức.
                </p>

              </div>

              <button
                type="button"
                onClick={removeImage}
                aria-label="Xóa ảnh đã chọn"
                className="shrink-0 rounded-lg p-2 text-primary transition hover:bg-white"
              >
                <X size={17} />
              </button>

            </div>

          )}

        </section>

        {/* ================= CATEGORIES ================= */}

        <section className="mt-7">

          <div className="flex flex-wrap items-center justify-between gap-3">

            <div>
              <h2 className="text-xl font-bold tracking-tight">
                Khám phá danh mục
              </h2>

              <p className="mt-1 text-xs text-text-secondary">
                Tìm vật phẩm theo nhóm phù hợp.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setSelectedCategory('ALL')}
              className="text-xs font-semibold text-primary hover:underline"
            >
              Tất cả danh mục
            </button>

          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">

            {categories.map((category) => {

              const Icon = category.icon

              const isActive =
                selectedCategory === category.name

              return (
                <button
                  key={category.name}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() =>
                    setSelectedCategory(
                      isActive ? 'ALL' : category.name
                    )
                  }
                  className={`flex flex-col items-center gap-2 rounded-xl border p-3 transition hover:-translate-y-0.5 hover:shadow-sm ${
                    isActive
                      ? 'border-primary bg-primary-light'
                      : 'border-border bg-white'
                  }`}
                >

                  <div
                    className={`rounded-lg p-2.5 transition ${
                      isActive
                        ? 'bg-primary text-white'
                        : 'bg-primary-light text-primary'
                    }`}
                  >
                    <Icon
                      size={22}
                      strokeWidth={1.7}
                    />
                  </div>

                  <span className="text-xs font-semibold">
                    {category.name}
                  </span>

                </button>
              )
            })}

          </div>

        </section>

        {/* ================= RECENT REPORTS ================= */}

        <section
          ref={resultsRef}
          className="mt-8 scroll-mt-24"
        >

          <div className="flex flex-wrap items-end justify-between gap-4">

            <div>

              <p className="mb-1 text-xs font-semibold tracking-widest text-primary">
                CAMPUS COMMUNITY
              </p>

              <h2 className="text-xl font-bold tracking-tight">
                Bài đăng gần đây
              </h2>

              <p className="mt-1 text-xs text-text-secondary">
                Tìm thấy{' '}

                <span className="font-semibold text-primary">
                  {filteredReports.length}
                </span>

                {' '}vật phẩm đang hiển thị
              </p>

            </div>

            {/* LOST / FOUND Filter */}
            <div className="flex flex-wrap gap-1 rounded-lg border border-border bg-white p-1">

              {filters.map((filter) => (

                <button
                  key={filter.value}
                  type="button"
                  aria-pressed={
                    selectedType === filter.value
                  }
                  onClick={() =>
                    setSelectedType(filter.value)
                  }
                  className={`rounded-md px-3 py-2 text-xs font-semibold transition ${
                    selectedType === filter.value
                      ? 'bg-primary text-white'
                      : 'text-text-secondary hover:bg-primary-light hover:text-primary'
                  }`}
                >
                  {filter.label}
                </button>

              ))}

            </div>

          </div>

          {/* ================= ACTIVE FILTERS ================= */}

          {hasFilters && (

            <div className="mt-4 flex flex-wrap items-center gap-2">

              <span className="text-xs text-text-secondary">
                Đang áp dụng bộ lọc
              </span>

              {searchQuery.trim() && (
                <span className="max-w-full break-words rounded-full border border-border bg-white px-3 py-1 text-xs">
                  Từ khóa: {searchQuery}
                </span>
              )}

              {selectedCategory !== 'ALL' && (
                <span className="rounded-full bg-primary-light px-3 py-1 text-xs font-medium text-primary">
                  {selectedCategory}
                </span>
              )}

              {selectedType !== 'ALL' && (
                <span className={`rounded-full px-3 py-1 text-xs font-medium ${
                  selectedType === 'LOST'
                    ? 'bg-red-50 text-red-700'
                    : 'bg-emerald-50 text-emerald-800'
                }`}>
                  {selectedType}
                </span>
              )}

              <button
                type="button"
                onClick={resetFilters}
                className="flex items-center gap-1.5 rounded-full bg-primary-light px-3 py-1.5 text-xs font-semibold text-primary transition hover:bg-primary/15"
              >
                <X size={13} />
                Xóa bộ lọc
              </button>

            </div>

          )}

          {/* ================= REPORTS GRID ================= */}

          {!isAuthenticated && <Link to="/login" className="text-primary underline">Đăng nhập để xem bài đăng</Link>}
          {isAuthenticated && feed.isPending && <LoadingState />}
          {feed.isError && <ErrorState error={feed.error} onRetry={() => void feed.refetch()} />}
          {(!isAuthenticated || feed.isPending || feed.isError) && !filteredReports.length ? null : filteredReports.length > 0 ? (

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">

              {filteredReports.map((report) => (

                <ReportCard
                  key={report.id}
                  report={report}
                />

              ))}

            </div>

          ) : (

            <div className="mt-5 flex flex-col items-center rounded-xl border border-dashed border-border bg-white p-8 text-center">

              <div className="rounded-xl bg-primary-light p-4 text-primary">
                <SearchX size={30} />
              </div>

              <h3 className="mt-4 text-lg font-semibold">
                Không tìm thấy vật phẩm
              </h3>

              <p className="mt-2 max-w-sm text-sm text-text-secondary">
                Hãy thử từ khóa khác hoặc thay đổi
                bộ lọc để tìm thêm vật phẩm.
              </p>

              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-dark"
              >
                Xóa bộ lọc
              </button>

            </div>

          )}

        </section>

        {feed.hasNextPage && <div className="mt-5 text-center"><button disabled={feed.isFetchingNextPage} onClick={() => void feed.fetchNextPage()} className="rounded-lg border border-border bg-white px-5 py-2.5 text-sm font-semibold text-primary hover:bg-primary-light disabled:opacity-50">Tải thêm bài đăng</button></div>}

        {/* ================= CALL TO ACTION ================= */}

        <section className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-primary/10 bg-primary-light p-5">

          <div>

            <h2 className="text-lg font-bold">
              Bạn vừa nhặt được một vật phẩm?
            </h2>

            <p className="mt-1 text-xs text-text-secondary">
              Hãy giúp vật phẩm trở về đúng chủ nhân.
            </p>

          </div>

          <Link
            to="/reports/create?type=FOUND"
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-dark"
          >
            Đăng bài ngay
            <ArrowRight size={16} />
          </Link>

        </section>

      </div>
    </main>
  )
}
