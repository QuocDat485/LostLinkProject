
import { useEffect, useState } from 'react'

import {
  Bell,
  Sparkles,
  CheckCheck,
  RefreshCw,
  LoaderCircle,
  BellOff,
  MapPin,
} from 'lucide-react'

import { Link } from 'react-router-dom'
import { fetchAuthSession } from 'aws-amplify/auth'

import { aiClient } from '../../services/api/aiClient'

import MockNotificationsPage from './MockNotificationsPage'

interface MatchReport {
  report_id: string
  title: string
  location: string
  caption: string
}

interface AIMatch {
  match_id: string
  lost_report: MatchReport
  found_report: MatchReport
  final_score: number
  created_at: string
}

function notificationKey(match: AIMatch) {
  return `${match.match_id}:${match.created_at || ''}`
}

function loadReadIds(key: string): string[] {
  try {
    const value = JSON.parse(
      localStorage.getItem(key) || '[]'
    )

    return Array.isArray(value)
      ? value.filter(
          (item): item is string =>
            typeof item === 'string'
        )
      : []
  } catch {
    return []
  }
}

function formatDate(value: string) {
  if (!value) return ''

  const date = new Date(value)

  return Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleString('vi-VN')
}

function AINotifications() {

  const [matches, setMatches] =
    useState<AIMatch[]>([])

  const [readIds, setReadIds] =
    useState<string[]>([])

  const [storageKey, setStorageKey] =
    useState('')

  const [loading, setLoading] =
    useState(true)

  const [error, setError] =
    useState('')

  const [refresh, setRefresh] =
    useState(0)

  useEffect(() => {

    const controller = new AbortController()

    async function loadNotifications() {

      setLoading(true)
      setError('')
      setMatches([])
      setReadIds([])
      setStorageKey('')

      try {

        const session = await fetchAuthSession()

        const subject =
          session.tokens?.accessToken?.payload.sub

        if (typeof subject !== 'string') {
          throw new Error(
            'Vui lòng đăng nhập để xem thông báo.'
          )
        }

        const key = `lostlink-ai-read:${subject}`

        const response = await aiClient.get(
          '/ui/matches',
          { signal: controller.signal }
        )

        const rows = response.data?.matches

        if (!Array.isArray(rows)) {
          throw new Error(
            'Dữ liệu thông báo không hợp lệ.'
          )
        }

        if (controller.signal.aborted) return

        setStorageKey(key)
        setReadIds(loadReadIds(key))
        setMatches(rows)

      } catch (err) {

        if (controller.signal.aborted) return

        setError(
          err instanceof Error
            ? err.message
            : 'Không thể tải thông báo AI.'
        )

      } finally {

        if (!controller.signal.aborted) {
          setLoading(false)
        }

      }
    }

    void loadNotifications()

    return () => controller.abort()

  }, [refresh])

  const unreadCount = matches.filter(
    match => !readIds.includes(
      notificationKey(match)
    )
  ).length

  function saveReadIds(ids: string[]) {

    const unique = [...new Set(ids)]

    setReadIds(unique)

    if (!storageKey) return

    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify(unique)
      )
    } catch {
      // Read status remains available in memory.
    }
  }

  function markRead(match: AIMatch) {
    saveReadIds([
      ...readIds,
      notificationKey(match),
    ])
  }

  function markAllRead() {
    saveReadIds([
      ...readIds,
      ...matches.map(notificationKey),
    ])
  }

  return (

    <main className="mx-auto max-w-4xl px-4 py-6">

      {/* HEADER */}

      <section className="rounded-2xl bg-primary-light p-6">

        <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-primary">
          <Bell size={16} />
          AI NOTIFICATIONS
        </div>

        <h1 className="mt-3 text-3xl font-bold">
          Thông báo
        </h1>

        <p className="mt-2 text-sm text-text-secondary">
          Theo dõi các vật phẩm có khả năng
          trùng khớp được AI đề xuất.
        </p>

      </section>

      {/* TOOLBAR */}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">

        <div className="flex items-center gap-2">

          <h2 className="font-bold">
            Thông báo AI
          </h2>

          {unreadCount > 0 && (
            <span className="rounded-full bg-primary px-2 py-1 text-xs font-semibold text-white">
              {unreadCount} chưa đọc
            </span>
          )}

        </div>

        <div className="flex gap-2">

          <button
            type="button"
            disabled={loading}
            onClick={() => setRefresh(v => v + 1)}
            className="rounded-lg border border-border bg-white p-2 disabled:opacity-50"
            aria-label="Làm mới thông báo"
          >
            <RefreshCw
              size={17}
              className={loading ? 'animate-spin' : ''}
            />
          </button>

          <button
            type="button"
            disabled={loading || unreadCount === 0}
            onClick={markAllRead}
            className="inline-flex items-center gap-2 rounded-lg border border-border bg-white px-3 py-2 text-xs font-medium disabled:opacity-50"
          >
            <CheckCheck size={16} />
            Đọc tất cả
          </button>

        </div>

      </div>

      {/* LOADING */}

      {loading ? (

        <div className="mt-5 rounded-xl border border-border bg-white p-10 text-center">

          <LoaderCircle
            size={32}
            className="mx-auto animate-spin text-primary"
          />

          <p className="mt-3 text-sm">
            Đang tải thông báo AI...
          </p>

        </div>

      ) : error ? (

        <div
          role="alert"
          className="mt-5 rounded-lg bg-red-50 p-4 text-sm text-red-700"
        >
          {error}
        </div>

      ) : matches.length === 0 ? (

        <div className="mt-5 rounded-xl border border-dashed border-border bg-white p-10 text-center">

          <BellOff
            size={36}
            className="mx-auto text-text-secondary"
          />

          <p className="mt-3 font-semibold">
            Chưa có thông báo AI
          </p>

        </div>

      ) : (

        <div className="mt-5 space-y-3">

          {matches.map(match => {

            const isRead = readIds.includes(
              notificationKey(match)
            )

            return (

              <article
                key={match.match_id}
                className={`rounded-xl border p-4 transition ${
                  isRead
                    ? 'border-border bg-white'
                    : 'border-primary/20 bg-primary-light'
                }`}
              >

                <div className="flex items-start gap-3">

                  <div className="shrink-0 rounded-xl bg-white p-3 text-primary">

                    <Sparkles size={24} />

                  </div>

                  <div className="min-w-0 flex-1">

                    <div className="flex items-center gap-2">

                      <h3 className="text-sm font-bold">
                        AI đề xuất vật phẩm tương tự
                      </h3>

                      {!isRead && (
                        <span className="h-2 w-2 shrink-0 rounded-full bg-primary" />
                      )}

                    </div>

                    <p className="mt-2 text-sm leading-relaxed text-text-secondary">

                      Vật phẩm{' '}

                      <strong>
                        {match.found_report.title ||
                          match.found_report.report_id}
                      </strong>

                      {' '}có khả năng phù hợp với tin báo mất{' '}

                      <strong>
                        {match.lost_report.title ||
                          match.lost_report.report_id}
                      </strong>.

                    </p>

                    <p className="mt-2 flex items-center gap-1 text-xs text-text-secondary">

                      <MapPin size={14} />

                      {match.found_report.location ||
                        'Chưa có vị trí'}

                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-3">

                      <span className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-primary">

                        Final Score:{' '}

                        {Number.isFinite(match.final_score)
                          ? match.final_score.toFixed(3)
                          : '—'}

                      </span>

                      <span className="text-xs text-text-secondary">

                        {formatDate(match.created_at)}

                      </span>

                    </div>

                    <div className="mt-4 flex flex-wrap gap-3">

                      <Link
                        to="/matches"
                        onClick={() => markRead(match)}
                        className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white"
                      >

                        Xem kết quả đối sánh

                      </Link>

                      {!isRead && (

                        <button
                          type="button"
                          onClick={() => markRead(match)}
                          className="text-xs font-medium text-text-secondary hover:text-primary"
                        >

                          Đánh dấu đã đọc

                        </button>

                      )}

                    </div>

                  </div>

                </div>

              </article>

            )
          })}

        </div>

      )}

      <p className="mt-6 text-center text-xs text-text-secondary">

        Thông báo được tổng hợp từ dữ liệu AI Matching Lab.
        Trạng thái đã đọc được lưu trên trình duyệt.

      </p>

    </main>

  )
}

export default function NotificationsPage() {

  const [source, setSource] =
    useState<'live' | 'mock'>('live')

  return (

    <>

      <div className="mx-auto flex max-w-4xl gap-2 px-4 pt-4">

        <button
          type="button"
          onClick={() => setSource('live')}
          className={`rounded-lg px-4 py-2 text-sm font-semibold ${
            source === 'live'
              ? 'bg-primary text-white'
              : 'border border-border'
          }`}
        >
          Thông báo AI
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
        ? <AINotifications />
        : <MockNotificationsPage />
      }

    </>

  )
}
