
import { useEffect, useState } from 'react'

import {
  Sparkles,
  MapPin,
  Package,
  RefreshCw,
  LoaderCircle,
  ArrowLeftRight,
} from 'lucide-react'

import { aiClient } from '../../services/api/aiClient'

import MockMatchesPage from './MockMatchesPage'

interface MatchReport {
  report_id: string
  title: string
  report_type: string
  category: string
  location: string
  caption: string
}

interface AIMatch {
  match_id: string
  status: string
  lost_report: MatchReport
  found_report: MatchReport
  image_similarity: number | null
  text_similarity: number | null
  matching_score: number | null
  location_score: number | null
  time_score: number | null
  final_score: number
}

function ScoreRow({
  label,
  value,
}: {
  label: string
  value: number | null
}) {
  const valid =
    typeof value === 'number' &&
    Number.isFinite(value)

  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs">
        <span className="text-text-secondary">
          {label}
        </span>

        <span className="font-semibold text-primary">
          {valid ? value.toFixed(3) : '—'}
        </span>
      </div>

      <div className="h-2 overflow-hidden rounded-full bg-gray-100">
        <div
          className="h-full rounded-full bg-primary"
          style={{
            width: `${
              valid
                ? Math.max(0, Math.min(1, value)) * 100
                : 0
            }%`,
          }}
        />
      </div>
    </div>
  )
}

function ReportItem({
  report,
}: {
  report: MatchReport
}) {

  const found = report.report_type === 'FOUND'

  return (
    <div className="min-w-0 rounded-xl border border-border p-4">

      <div className="flex h-24 items-center justify-center rounded-lg bg-primary-light">
        <Package size={36} className="text-primary" />
      </div>

      <span className={`mt-3 inline-block rounded-full px-2 py-1 text-xs font-semibold ${
        found
          ? 'bg-green-100 text-green-700'
          : 'bg-orange-100 text-orange-700'
      }`}>
        {found ? 'Đã nhặt được' : 'Bị thất lạc'}
      </span>

      <h3 className="mt-2 break-words font-semibold">
        {report.title || report.report_id}
      </h3>

      <p className="mt-2 flex items-center gap-1 text-xs text-text-secondary">
        <MapPin size={14} />
        {report.location || 'Chưa có vị trí'}
      </p>

      <p className="mt-2 text-xs leading-relaxed text-text-secondary">
        {report.caption}
      </p>

      <p className="mt-2 break-all text-xs text-text-secondary">
        {report.report_id}
      </p>

    </div>
  )
}

function LiveMatches() {

  const [matches, setMatches] =
    useState<AIMatch[]>([])

  const [loading, setLoading] = useState(true)

  const [error, setError] = useState('')

  const [refresh, setRefresh] = useState(0)

  useEffect(() => {

    const controller = new AbortController()

    async function loadMatches() {

      setLoading(true)
      setError('')
      setMatches([])

      try {

        const response = await aiClient.get(
          '/ui/matches',
          { signal: controller.signal }
        )

        if (!Array.isArray(response.data?.matches)) {
          throw new Error('Dữ liệu Matching không hợp lệ.')
        }

        if (!controller.signal.aborted) {
          setMatches(response.data.matches)
        }

      } catch (err) {

        if (controller.signal.aborted) return

        setError(
          err instanceof Error
            ? err.message
            : 'Không thể tải kết quả Matching.'
        )

      } finally {

        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    void loadMatches()

    return () => controller.abort()

  }, [refresh])

  return (

    <main className="mx-auto max-w-6xl px-4 py-6">

      <section className="rounded-2xl bg-primary-light p-6">

        <div className="flex items-center gap-2 text-xs font-semibold text-primary">
          <Sparkles size={16} />
          AUTOMATIC MATCHING
        </div>

        <h1 className="mt-3 text-3xl font-bold">
          Vật phẩm có khả năng trùng khớp
        </h1>

        <p className="mt-2 text-sm text-text-secondary">
          AI kết hợp hình ảnh, văn bản, vị trí
          và thời gian để đề xuất các cặp vật phẩm.
        </p>

      </section>

      <div className="mt-5 flex items-center justify-between gap-3">

        <div>
          <h2 className="font-bold">
            Kết quả đối sánh
          </h2>

          <p className="mt-1 text-xs text-text-secondary">
            {loading
              ? 'Đang tải...'
              : `${matches.length} cặp vật phẩm`}
          </p>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={() => setRefresh(value => value + 1)}
          className="flex items-center gap-2 rounded-lg border border-border bg-white px-4 py-2 text-sm font-medium disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={loading ? 'animate-spin' : ''}
          />
          Làm mới
        </button>

      </div>

      {loading ? (

        <div className="mt-5 rounded-xl border border-border bg-white p-10 text-center">
          <LoaderCircle
            className="mx-auto animate-spin text-primary"
            size={36}
          />
          <p className="mt-3 text-sm">
            Đang tải kết quả AI...
          </p>
        </div>

      ) : error ? (

        <div role="alert" className="mt-5 rounded-lg bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>

      ) : matches.length === 0 ? (

        <div className="mt-5 rounded-xl border border-dashed border-border p-10 text-center">
          Chưa có vật phẩm phù hợp.
        </div>

      ) : (

        <div className="mt-5 grid gap-5 lg:grid-cols-2">

          {matches.map(match => (

            <article
              key={match.match_id}
              className="space-y-4 rounded-2xl border border-border bg-white p-4"
            >

              <div className="flex items-center justify-between gap-2">

                <span className="flex items-center gap-1 rounded-full bg-primary-light px-3 py-1 text-xs font-semibold text-primary">
                  <Sparkles size={14} />
                  AI đề xuất
                </span>

                <div className="text-right">
                  <p className="text-xs text-text-secondary">
                    Final Score
                  </p>

                  <p className="text-2xl font-bold text-primary">
                    {match.final_score.toFixed(3)}
                  </p>
                </div>

              </div>

              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">

                <ReportItem report={match.lost_report} />

                <ArrowLeftRight
                  size={20}
                  className="text-primary"
                />

                <ReportItem report={match.found_report} />

              </div>

              <div className="space-y-3 rounded-xl bg-background p-4">

                <h3 className="text-sm font-semibold">
                  Chi tiết đối sánh
                </h3>

                <ScoreRow
                  label="Image similarity"
                  value={match.image_similarity}
                />

                <ScoreRow
                  label="Text similarity"
                  value={match.text_similarity}
                />

                <ScoreRow
                  label="Location score"
                  value={match.location_score}
                />

                <ScoreRow
                  label="Time score"
                  value={match.time_score}
                />

              </div>

              <p className="text-xs leading-relaxed text-text-secondary">
                Đây là ứng viên do AI đề xuất,
                chưa xác nhận hai vật phẩm là cùng một món đồ.
              </p>

            </article>

          ))}

        </div>

      )}

      <p className="mt-6 text-center text-xs text-text-secondary">
        Dữ liệu AI Lab thật · Amazon DynamoDB
      </p>

    </main>

  )
}

export default function MatchesPage() {

  const [source, setSource] =
    useState<'live' | 'mock'>('live')

  return (

    <>

      <div className="mx-auto flex max-w-6xl gap-2 px-4 pt-4">

        <button
          type="button"
          onClick={() => setSource('live')}
          className={`rounded-lg px-4 py-2 text-sm font-semibold ${
            source === 'live'
              ? 'bg-primary text-white'
              : 'border border-border'
          }`}
        >
          AI Matching
        </button>

        <button
          type="button"
          onClick={() => setSource('mock')}
          className={`rounded-lg px-4 py-2 text-sm font-semibold ${
            source === 'mock'
              ? 'bg-primary text-white'
              : 'border border-border'
          }`}
        >
          Dữ liệu mẫu
        </button>

      </div>

      {source === 'live'
        ? <LiveMatches />
        : <MockMatchesPage />
      }

    </>

  )
}
