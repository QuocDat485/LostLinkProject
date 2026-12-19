
import { useState } from 'react'
import { Link } from 'react-router-dom'

import {
  Search,
  Plus,
  SlidersHorizontal,
  MapPin,
  Package,
  SearchX,
  ChevronRight,
  X,
  ArrowUpDown,
} from 'lucide-react'

import ReportCard from '../../components/common/ReportCard'
import { useMemberFeed, memberCard } from '../../hooks/useMember'
import LoadingState from '../../components/common/LoadingState'
import ErrorState from '../../components/common/ErrorState'
import { matchesSearch } from '../../utils/search'

import type {
  ReportType,
  ReportCategory,
} from '../../types/report'

interface ReportListPageProps {
  type: ReportType
}

const categories: ReportCategory[] = [
  'Điện tử',
  'Ví & phụ kiện',
  'Giấy tờ',
  'Balo & túi',
  'Khác',
  'Chìa khóa',
]

type SortType = 'newest' | 'oldest' | 'name'

export default function ReportListPage({
  type,
}: ReportListPageProps) {
  const isLost = type === 'LOST'

  const [query, setQuery] = useState('')

  const [category, setCategory] =
    useState<ReportCategory | 'ALL'>('ALL')

  const [location, setLocation] = useState('ALL')

  const [sort, setSort] =
    useState<SortType>('newest')

  // Lấy các bài đăng theo loại LOST hoặc FOUND
  const feed = useMemberFeed(type)
  const { isPending, isError, error, refetch, hasNextPage, fetchNextPage, isFetchingNextPage } = feed
  const reports = [...new Map(feed.data?.pages.flatMap(page => page.items).map(item => [item.reportId, item]) || []).values()].map(memberCard)

  // Danh sách khu vực từ các trang Member 2 đã tải
  const locations = [
    ...new Set(
      reports.map((report) => report.location)
    ),
  ]

  // Lọc bài đăng
  const filteredReports = reports.filter((report) => {
    const searchMatched = matchesSearch(query, [
      report.title,
      report.description,
      report.category,
      report.location,
    ])

    const categoryMatched =
      category === 'ALL' ||
      report.category === category

    const locationMatched =
      location === 'ALL' ||
      report.location === location

    return (
      searchMatched &&
      categoryMatched &&
      locationMatched
    )
  })

  // Sắp xếp dữ liệu
  const sortedReports = [...filteredReports]

  if (sort === 'oldest') {
    sortedReports.reverse()
  }

  if (sort === 'name') {
    sortedReports.sort((a, b) =>
      a.title.localeCompare(b.title, 'vi')
    )
  }

  const hasFilters =
    query !== '' ||
    category !== 'ALL' ||
    location !== 'ALL' ||
    sort !== 'newest'

  function resetFilters() {
    setQuery('')
    setCategory('ALL')
    setLocation('ALL')
    setSort('newest')
  }

  const selectClass =
    'w-full rounded-lg border border-border bg-white px-3 py-2.5 text-sm text-text-primary outline-none transition focus:border-primary'

  if (isPending) {
    return <main className="mx-auto max-w-7xl px-4 py-6"><LoadingState /></main>
  }
  if (isError) {
    return <main className="mx-auto max-w-7xl px-4 py-6"><ErrorState error={error} onRetry={() => { void refetch() }} /></main>
  }

  return (
    <main className="bg-background">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">

        {/* Breadcrumb */}
        <div className="mb-5 flex items-center gap-2 text-xs text-text-secondary">

          <Link
            to="/"
            className="transition hover:text-primary"
          >
            Trang chủ
          </Link>

          <ChevronRight size={14} />

          <span className="font-medium text-primary">
            {isLost ? 'Đồ bị mất' : 'Đồ nhặt được'}
          </span>

        </div>

        {/* Header */}
        <section className="rounded-2xl border border-primary/10 bg-primary-light p-5 sm:p-6">

          <div className="flex flex-wrap items-center justify-between gap-4">

            <div>

              <span
                className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                  isLost
                    ? 'bg-red-50 text-red-700'
                    : 'bg-emerald-50 text-emerald-800'
                }`}
              >
                {type}
              </span>

              <h1 className="mt-2 text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">

                {isLost
                  ? 'Đồ bị mất'
                  : 'Đồ nhặt được'}

              </h1>

              <p className="mt-2 text-sm text-text-secondary">

                {isLost
                  ? 'Cùng cộng đồng tìm lại những vật phẩm đang thất lạc.'
                  : 'Tìm vật phẩm của bạn và giúp đồ thất lạc về đúng chủ.'}

              </p>

            </div>

            <Link
              to={`/reports/create?type=${type}`}
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-dark"
            >

              <Plus size={17} />

              {isLost
                ? 'Báo mất đồ'
                : 'Báo nhặt được đồ'}

            </Link>

          </div>
        </section>

        {/* Filters */}
        <section className="mt-5 rounded-xl border border-border bg-white p-4">

          <div className="mb-3 flex items-center justify-between">

            <div className="flex items-center gap-2">

              <SlidersHorizontal
                size={17}
                className="text-primary"
              />

              <h2 className="text-sm font-semibold">
                Bộ lọc tìm kiếm
              </h2>

            </div>

            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="flex items-center gap-1 text-xs font-medium text-primary hover:underline"
              >
                <X size={14} />
                Xóa bộ lọc
              </button>
            )}

          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr]">

            {/* Search input */}
            <div className="flex items-center gap-2 rounded-lg border border-border px-3 focus-within:border-primary">

              <Search
                size={18}
                className="shrink-0 text-text-muted"
              />

              <input
                type="search"
                aria-label="Tìm kiếm vật phẩm"
                value={query}
                onChange={(e) =>
                  setQuery(e.target.value)
                }
                placeholder="Tìm tên, mô tả vật phẩm..."
                className="min-w-0 flex-1 py-2.5 text-sm outline-none placeholder:text-text-muted"
              />

            </div>

            {/* Category filter */}
            <div className="relative">

              <Package
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
              />

              <select
                aria-label="Danh mục vật phẩm"
                value={category}
                onChange={(e) =>
                  setCategory(
                    e.target.value as ReportCategory | 'ALL'
                  )
                }
                className={`${selectClass} pl-9`}
              >

                <option value="ALL">
                  Tất cả danh mục
                </option>

                {categories.map((item) => (

                  <option key={item} value={item}>
                    {item}
                  </option>

                ))}

              </select>
            </div>

            {/* Location filter */}
            <div className="relative">

              <MapPin
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
              />

              <select
                aria-label="Khu vực"
                value={location}
                onChange={(e) =>
                  setLocation(e.target.value)
                }
                className={`${selectClass} pl-9`}
              >

                <option value="ALL">
                  Tất cả khu vực
                </option>

                {locations.map((item) => (

                  <option key={item} value={item}>
                    {item}
                  </option>

                ))}

              </select>

            </div>
          </div>

        </section>

        {/* Results heading */}
        <section className="mt-7">

          <div className="flex flex-wrap items-center justify-between gap-3">

            <div>

              <h2 className="text-xl font-semibold">
                Danh sách vật phẩm
              </h2>

              <p className="mt-1 text-xs text-text-secondary">

                Tìm thấy{' '}

                <span className="font-semibold text-primary">
                  {sortedReports.length}
                </span>

                {' '}vật phẩm

              </p>

            </div>

            {/* Sort */}
            <div className="flex items-center gap-2">

              <ArrowUpDown
                size={16}
                className="text-text-secondary"
              />

              <select
                aria-label="Sắp xếp vật phẩm"
                value={sort}
                onChange={(e) =>
                  setSort(e.target.value as SortType)
                }
                className="rounded-lg border border-border bg-white px-3 py-2 text-xs font-medium outline-none focus:border-primary"
              >

                <option value="newest">
                  Mới nhất
                </option>

                <option value="oldest">
                  Cũ nhất
                </option>

                <option value="name">
                  Tên A - Z
                </option>

              </select>

            </div>
          </div>

          {/* Results */}
          {sortedReports.length > 0 ? (

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">

              {sortedReports.map((report) => (

                <ReportCard
                  key={report.id}
                  report={report}
                />

              ))}

            </div>

          ) : (

            /* Empty state */
            <div className="mt-5 flex flex-col items-center rounded-xl border border-dashed border-border bg-white p-10 text-center">

              <div className="rounded-xl bg-primary-light p-4 text-primary">
                <SearchX size={30} />
              </div>

              <h3 className="mt-4 text-lg font-semibold">
                Không tìm thấy vật phẩm
              </h3>

              <p className="mt-2 text-sm text-text-secondary">
                Hãy thử từ khóa khác hoặc thay đổi bộ lọc.
              </p>

              <button
                type="button"
                onClick={resetFilters}
                className="mt-5 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white transition hover:bg-primary-dark"
              >
                Xóa bộ lọc
              </button>

            </div>

          )}

        </section>
        <p className="mt-4 text-xs text-text-muted">Kết quả dựa trên các bài đăng đang hiển thị.</p>
        {hasNextPage && <div className="mt-4 text-center"><button disabled={isFetchingNextPage} onClick={() => void fetchNextPage()} className="rounded-lg border border-border bg-white px-5 py-2.5 text-sm font-semibold text-primary hover:bg-primary-light disabled:opacity-50">Tải thêm bài đăng</button></div>}
      </div>
    </main>
  )
}
