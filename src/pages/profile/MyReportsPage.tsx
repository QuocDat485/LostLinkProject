
import { useEffect, useState } from 'react'
import { Sparkles, RefreshCw, Package } from 'lucide-react'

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
}

const statuses: Record<string, string> = {
  PENDING: 'Đang chờ xử lý',
  PROCESSING: 'AI đang phân tích',
  READY: 'Đã phân tích xong',
  FAILED: 'Xử lý thất bại',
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

    aiClient.get('/ui/reports', {
      signal: controller.signal,
    }).then(response => {
      if (!Array.isArray(response.data?.reports)) {
        throw new Error('Dữ liệu Report không hợp lệ.')
      }

      if (!controller.signal.aborted) {
        setReports(response.data.reports)
      }
    }).catch(err => {
      if (!controller.signal.aborted) {
        setError(
          err instanceof Error
            ? err.message
            : 'Không thể tải danh sách tin.'
        )
      }
    }).finally(() => {
      if (!controller.signal.aborted) {
        setLoading(false)
      }
    })

    return () => controller.abort()
  }, [refresh])

  return (
    <main className="mx-auto max-w-6xl px-4 py-6">
      <section className="rounded-2xl bg-primary-light p-6">
        <p className="flex items-center gap-2 text-xs font-semibold text-primary">
          <Sparkles size={16} />
          AI REPORTS
        </p>

        <h1 className="mt-3 text-3xl font-bold">
          Tin của tôi
        </h1>

        <p className="mt-2 text-sm text-text-secondary">
          Theo dõi các tin đã đăng và kết quả phân tích AI.
        </p>
      </section>

      <div className="my-5 flex items-center justify-between">
        <h2 className="font-semibold">
          {reports.length} tin vật phẩm
        </h2>

        <button
          type="button"
          disabled={loading}
          onClick={() => setRefresh(v => v + 1)}
          className="flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm"
        >
          <RefreshCw
            size={16}
            className={loading ? 'animate-spin' : ''}
          />
          Làm mới
        </button>
      </div>

      {loading ? (
        <p role="status">Đang tải dữ liệu...</p>
      ) : error ? (
        <p role="alert" className="rounded-lg bg-red-50 p-4 text-red-700">
          {error}
        </p>
      ) : reports.length === 0 ? (
        <p className="rounded-xl border border-border p-8 text-center">
          Bạn chưa đăng tin AI nào.
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {reports.map(report => (
            <article
              key={report.report_id}
              className="space-y-3 rounded-xl border border-border bg-white p-4"
            >
              <div className="flex h-28 items-center justify-center rounded-lg bg-primary-light">
                <Package size={40} className="text-primary" />
              </div>

              <span className="text-xs font-semibold text-primary">
                {report.report_type === 'LOST'
                  ? 'Bị thất lạc'
                  : 'Đã nhặt được'}
              </span>

              <h3 className="font-bold">{report.title}</h3>

              <p className="text-sm text-text-secondary">
                {report.location}
              </p>

              <p className={`rounded-lg p-2 text-xs font-semibold ${
                report.processing_status === 'FAILED'
                  ? 'bg-red-50 text-red-700'
                  : 'bg-primary-light text-primary'
              }`}>
                {statuses[report.processing_status] ||
                  report.processing_status}
              </p>

              {report.category && (
                <p className="text-sm">
                  Danh mục: {report.category}
                </p>
              )}

              {report.caption && (
                <p className="text-sm text-text-secondary">
                  {report.caption}
                </p>
              )}

              {typeof report.processing_ms === 'number' && (
                <p className="text-xs text-primary">
                  AI Processing: {report.processing_ms} ms
                </p>
              )}

              <p className="break-all text-xs text-text-secondary">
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
