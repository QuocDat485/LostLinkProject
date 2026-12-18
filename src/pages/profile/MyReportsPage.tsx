import { useEffect, useState } from 'react'

import {
  Sparkles,
  RefreshCw,
  Package,
  LoaderCircle,
  MapPin,
} from 'lucide-react'

import { aiClient } from '../../services/api/aiClient'
import MockMyReportsPage from './MockMyReportsPage'

interface AIReport {
  report_id: string
  title: string
  report_type: string
  location: string
  processing_status: string
  category?: string
  caption?: string
  processing_ms?: number
  image_url?: string | null
}

const statuses: Record<string, string> = {
  PENDING: 'Đang chờ xử lý',
  PROCESSING: 'AI đang phân tích',
  READY: 'Đã phân tích xong',
  FAILED: 'Xử lý thất bại',
}

function ReportImage({
  url,
  title,
}: {
  url?: string | null
  title: string
}) {
  const [failed, setFailed] = useState(false)

  if (!url || failed) {
    return (
      <div className="flex h-44 w-full flex-col items-center justify-center gap-2 rounded-xl bg-primary-light text-primary">
        <Package size={36} />

        <span className="text-xs">
          {failed
            ? 'Không tải được ảnh'
            : 'Chưa có hình ảnh'}
        </span>
      </div>
    )
  }

  return (
    <div className="h-44 w-full overflow-hidden rounded-xl bg-gray-50">
      <img
        src={url}
        alt={title}
        loading="lazy"
        onError={() => setFailed(true)}
        className="h-full w-full object-contain"
      />
    </div>
  )
}

function LiveMyReports() {
  const [reports, setReports] = useState<AIReport[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refresh, setRefresh] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    setLoading(true)
    setError('')

    aiClient
      .get('/ui/reports', {
        signal: controller.signal,
      })
      .then(response => {
        if (!Array.isArray(response.data?.reports)) {
          throw new Error('Dữ liệu Report không hợp lệ.')
        }

        if (!controller.signal.aborted) {
          setReports(response.data.reports)
        }
      })
      .catch(err => {
        if (!controller.signal.aborted) {
          setError(
            err instanceof Error
              ? err.message
              : 'Không thể tải danh sách tin.'
          )
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      })

    return () => controller.abort()
  }, [refresh])

  return (
    <main className="mx-auto max-w-6xl px-4 py-6">

      {/* Header */}

      <section className="rounded-2xl bg-primary-light p-5">
        <p className="flex items-center gap-2 text-xs font-semibold text-primary">
          <Sparkles size={16} />
          AI REPORTS
        </p>

        <h1 className="mt-3 text-2xl font-bold">
          Tin của tôi
        </h1>

        <p className="mt-2 text-sm text-text-secondary">
          Theo dõi các tin đã đăng và kết quả phân tích AI.
        </p>
      </section>

      {/* Toolbar */}

      <div className="my-5 flex items-center justify-between">

        <h2 className="text-sm font-semibold">
          {reports.length} tin vật phẩm
        </h2>

        <button
          type="button"
          disabled={loading}
          onClick={() => setRefresh(v => v + 1)}
          className="flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={loading ? 'animate-spin' : ''}
          />

          Làm mới
        </button>

      </div>

      {/* Loading */}

      {loading && (
        <div
          role="status"
          className="flex justify-center gap-2 py-12 text-sm text-primary"
        >
          <LoaderCircle
            size={20}
            className="animate-spin"
          />

          Đang tải bài đăng...
        </div>
      )}

      {/* Error */}

      {!loading && error && (
        <div
          role="alert"
          className="rounded-xl bg-red-50 p-4 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {/* Empty */}

      {!loading && !error && reports.length === 0 && (
        <div className="rounded-xl border border-border bg-white py-12 text-center">

          <Package
            size={40}
            className="mx-auto mb-3 text-text-muted"
          />

          <p className="font-medium">
            Bạn chưa có bài đăng nào
          </p>

        </div>
      )}

      {/* Report list */}

      {!loading && !error && reports.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">

          {reports.map(report => (

            <article
              key={report.report_id}
              className="space-y-3 rounded-2xl border border-border bg-white p-4 shadow-sm"
            >

              {/* Real image from S3 */}

              <ReportImage
                key={report.image_url ?? report.report_id}
                url={report.image_url}
                title={report.title}
              />

              {/* Report type */}

              <span className="text-xs font-semibold text-primary">
                {report.report_type === 'LOST'
                  ? 'Bị thất lạc'
                  : 'Đã nhặt được'}
              </span>

              <h3 className="text-base font-bold">
                {report.title}
              </h3>

              {/* Location */}

              <p className="flex items-center gap-2 text-sm text-text-secondary">
                <MapPin size={15} />

                {report.location}
              </p>

              {/* Processing status */}

              <p
                className={`rounded-lg p-2 text-xs font-semibold ${
                  report.processing_status === 'FAILED'
                    ? 'bg-red-50 text-red-700'
                    : report.processing_status === 'READY'
                      ? 'bg-primary-light text-primary'
                      : 'bg-amber-50 text-amber-700'
                }`}
              >
                {statuses[report.processing_status] ||
                  report.processing_status}
              </p>

              {/* AI category */}

              {report.category && (
                <p className="text-sm">
                  Danh mục: {report.category}
                </p>
              )}

              {/* AI caption */}

              {report.caption && (
                <p className="text-sm leading-relaxed text-text-secondary">
                  {report.caption}
                </p>
              )}

              {/* Processing time */}

              {typeof report.processing_ms === 'number' && (
                <p className="text-xs text-primary">
                  AI Processing: {report.processing_ms} ms
                </p>
              )}

              <p className="break-all text-xs text-text-muted">
                ID: {report.report_id}
              </p>

            </article>
          ))}

        </div>
      )}

    </main>
  )
}

export default function MyReportsPage() {
  const [source, setSource] = useState<'live' | 'mock'>('live')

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
          Tin AI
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
        ? <LiveMyReports />
        : <MockMyReportsPage />}

    </>
  )
}