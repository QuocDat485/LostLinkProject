import { useState } from 'react'
import { Link } from 'react-router-dom'

import {
  Sparkles,
  Package,
  MapPin,
  ArrowRight,
  ArrowLeftRight,
  SearchX,
  Info,
  Check,
} from 'lucide-react'

import { useAuth } from '../../context/auth-context'

import { getMyMatches } from '../../services/matchingService'

import ReportCard from '../../components/common/ReportCard'

import type { ReportType } from '../../types/report'

type MatchFilter = ReportType | 'ALL'

const filters = [
  { value: 'ALL', label: 'Tất cả' },
  { value: 'LOST', label: 'Đồ tôi bị mất' },
  { value: 'FOUND', label: 'Đồ tôi nhặt được' },
] as const

export default function MatchesPage() {
  const { user } = useAuth()

  const [filter, setFilter] =
    useState<MatchFilter>('ALL')

  const [sameLocationOnly, setSameLocationOnly] =
    useState(false)

  const matches = user
    ? getMyMatches(user.userId)
    : []

  const filteredMatches = matches.filter(
    (match) => {
      const typeMatched =
        filter === 'ALL' ||
        match.sourceReport.type === filter

      const locationMatched =
        !sameLocationOnly ||
        match.sameLocation

      return typeMatched && locationMatched
    }
  )

  return (
    <main className="bg-background">

      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">

        {/* ================= HEADER ================= */}

        <section className="rounded-xl border border-primary/10 bg-primary-light p-5">

          <div className="flex items-center gap-2 text-xs font-semibold tracking-widest text-primary">

            <Sparkles size={16} />

            SMART MATCHING

          </div>

          <h1 className="mt-2 text-2xl font-bold tracking-tight">
            Vật phẩm tương đồng
          </h1>

          <p className="mt-2 text-sm text-text-secondary">
            Khám phá những vật phẩm có khả năng
            liên quan đến bài đăng của bạn.
          </p>

        </section>

        {/* ================= FILTERS ================= */}

        <section className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-white p-3">

          <div className="flex flex-wrap gap-2">

            {filters.map((item) => (

              <button
                key={item.value}
                type="button"
                aria-pressed={filter === item.value}
                onClick={() =>
                  setFilter(item.value)
                }
                className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${
                  filter === item.value
                    ? 'bg-primary text-white'
                    : 'bg-background text-text-secondary hover:bg-primary-light'
                }`}
              >
                {item.label}
              </button>

            ))}

          </div>

          <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-text-secondary">

            <input
              type="checkbox"
              checked={sameLocationOnly}
              onChange={(e) =>
                setSameLocationOnly(e.target.checked)
              }
              className="h-4 w-4 accent-primary"
            />

            Chỉ cùng khu vực

          </label>

        </section>

        {/* ================= MOCK NOTICE ================= */}

        <div className="mt-3 flex items-start gap-2 rounded-lg border border-border bg-white p-3">

          <Info
            size={17}
            className="mt-0.5 shrink-0 text-primary"
          />

          <p className="text-xs leading-relaxed text-text-secondary">
            Đề xuất thử nghiệm dựa trên danh mục,
            loại bài đăng và khu vực. Chưa sử dụng
            AI để xác định độ tương đồng.
          </p>

        </div>

        {/* ================= RESULTS ================= */}

        <div className="mt-6 flex items-center justify-between gap-3">

          <h2 className="text-lg font-semibold">
            Đề xuất cho bạn
          </h2>

          <span className="text-xs font-medium text-primary">
            {filteredMatches.length} kết quả
          </span>

        </div>

        {filteredMatches.length > 0 ? (

          <section className="mt-4 grid gap-4 lg:grid-cols-2">

            {filteredMatches.map((match) => (

              <article
                key={match.id}
                className="min-w-0 rounded-xl border border-border bg-white p-4"
              >

                <div className="flex items-center gap-2 text-xs font-semibold text-primary">

                  <ArrowLeftRight size={16} />

                  Vật phẩm có thể liên quan

                </div>

                {/* Source report */}

                <div className="mt-3 flex items-center gap-3 rounded-lg border border-border bg-background p-3">

                  <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-primary-light text-primary">

                    {match.sourceReport.imageUrl ? (

                      <img
                        src={match.sourceReport.imageUrl}
                        alt={match.sourceReport.title}
                        className="h-full w-full object-contain"
                      />

                    ) : (

                      <Package size={25} />

                    )}

                  </div>

                  <div className="min-w-0 flex-1">

                    <p className="text-[11px] font-medium text-text-muted">
                      BÀI ĐĂNG CỦA BẠN
                    </p>

                    <Link
                      to={`/reports/${match.sourceReport.id}`}
                      className="mt-1 block break-words text-sm font-semibold hover:text-primary"
                    >
                      {match.sourceReport.title}
                    </Link>

                    <p className="mt-1 flex items-center gap-1 text-xs text-text-secondary">
                      <MapPin size={13} />
                      {match.sourceReport.location}
                    </p>

                  </div>

                  <span className={`rounded-full px-2 py-1 text-[11px] font-semibold ${
                    match.sourceReport.type === 'LOST'
                      ? 'bg-red-50 text-red-700'
                      : 'bg-emerald-50 text-emerald-700'
                  }`}>
                    {match.sourceReport.type}
                  </span>

                </div>

                {/* Target report */}

                <div className="mt-3">

                  <p className="mb-2 text-[11px] font-semibold tracking-wide text-text-secondary">
                    VẬT PHẨM ĐƯỢC ĐỀ XUẤT
                  </p>

                  <ReportCard
                    report={match.matchedReport}
                  />

                </div>

                {/* Matching reasons */}

                <div className="mt-3 rounded-lg bg-primary-light p-3">

                  <p className="text-xs font-semibold text-primary-dark">
                    Lý do đề xuất
                  </p>

                  <div className="mt-2 space-y-1.5">

                    {match.reasons.map((reason) => (

                      <div
                        key={reason}
                        className="flex items-center gap-2 text-xs text-primary-dark"
                      >
                        <Check size={14} />
                        {reason}
                      </div>

                    ))}

                  </div>

                </div>

                {/* Action */}

                <Link
                  to={`/reports/${match.matchedReport.id}`}
                  className="mt-3 flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-dark"
                >
                  Xem vật phẩm được đề xuất
                  <ArrowRight size={16} />
                </Link>

              </article>

            ))}

          </section>

        ) : (

          /* ================= EMPTY STATE ================= */

          <section className="mt-4 rounded-xl border border-dashed border-border bg-white p-8 text-center">

            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-primary-light text-primary">
              <SearchX size={28} />
            </div>

            <h3 className="mt-4 text-lg font-semibold">
              Chưa có vật phẩm phù hợp
            </h3>

            <p className="mt-2 text-sm text-text-secondary">
              Hãy đăng bài vật phẩm hoặc thay đổi
              bộ lọc để xem thêm đề xuất.
            </p>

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

          </section>

        )}

      </div>
    </main>
  )
}
