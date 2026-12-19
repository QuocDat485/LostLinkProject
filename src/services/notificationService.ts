import type { AxiosInstance, AxiosResponse } from 'axios'
import type { Notification, NotificationPage } from '../types/notification'

// This persistent feed belongs exclusively to AI. Member 2 uses memberService.

export function notificationPath(link: string) {
  // AI events must never navigate to a Member 2 report with the same ID.
  if (link === '/matches' || link === '/ai-lab/matches') return '/matches'
  if (link === '/my-reports') return '/ai-lab/reports'
  if (/^\/reports\/[\w-]+$/.test(link)) return '/ai-lab/reports'
  if (/^\/ai-lab\/(matches|reports|notifications)$/.test(link)) return link
  return null
}

const endpoint = '/ui/notifications'
const listeners = new Set<() => void>()
const initial: NotificationPage & { loading: boolean; error: string } = {
  notifications: [], unreadCount: 0, nextCursor: null, loading: true, error: '',
}

function publish() {
  listeners.forEach(listener => listener())
}

export function subscribeHistory(listener: () => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

let current: ReturnType<typeof createHistory> | undefined

export function getHistory(userId: string) {
  return current?.userId === userId ? current : undefined
}

export function historySnapshot(userId: string) {
  return getHistory(userId)?.snapshot() ?? initial
}

export function startHistory(userId: string, client: AxiosInstance) {
  current?.stop()
  const history = createHistory(userId, client)
  current = history
  void history.refresh()
  return history
}

function validateCursor(cursor: string | null, seen: Set<string>) {
  if (cursor === null) return
  if (typeof cursor !== 'string' || !cursor || seen.has(cursor)) {
    throw new Error('Invalid notification cursor')
  }
  seen.add(cursor)
}

function createHistory(userId: string, client: AxiosInstance) {
  const controller = new AbortController()
  const { signal } = controller
  const events = new Set<string>()
  let state = initial
  let depth = 1
  let cursors = new Set<string>()
  let busy = false
  let queued = false
  let retry = refresh

  // Rebuild loaded pages atomically so new arrivals cannot shift the page boundary.
  async function load(append: boolean) {
    const seen = append ? new Set(cursors) : new Set<string>()
    const rows = new Map<string, Notification>()
    if (append) state.notifications.forEach(item => rows.set(item.id, item))
    let cursor = append ? state.nextCursor : null
    let count = 0
    let pages = append ? depth : 0
    do {
      const { data } = await client.get<NotificationPage>(endpoint, {
        params: { limit: 50, cursor: cursor ?? undefined }, signal,
      })
      signal.throwIfAborted()
      if (!Array.isArray(data.notifications) ||
          !Number.isSafeInteger(data.unreadCount) || data.unreadCount < 0) {
        throw new Error('Invalid notification page')
      }
      validateCursor(data.nextCursor, seen)
      for (const item of data.notifications) {
        if (item.recipientId !== userId || typeof item.id !== 'string' || !item.id ||
            typeof item.title !== 'string' || typeof item.message !== 'string' ||
            typeof item.isRead !== 'boolean' || typeof item.link !== 'string' ||
            typeof item.type !== 'string' ||
            (item.createdAt != null && typeof item.createdAt !== 'string')) {
          throw new Error('Invalid notification')
        }
        if (!rows.has(item.id)) rows.set(item.id, item)
      }
      if (!pages || append) count = data.unreadCount
      pages++
      cursor = data.nextCursor
    } while (cursor && pages < depth)
    depth = pages
    cursors = seen
    state = { ...state, notifications: [...rows.values()], unreadCount: count, nextCursor: cursor }
  }

  async function patchAll() {
    const seen = new Set<string>()
    let cursor: string | null = null
    do {
      const response: AxiosResponse<{ nextCursor: string | null }> = await client.patch(
        endpoint + '/read-all', undefined, { signal, params: { cursor: cursor ?? undefined } }
      )
      signal.throwIfAborted()
      cursor = response.data.nextCursor
      validateCursor(cursor, seen)
    } while (cursor)
  }

  type Action = 'refresh' | 'append' | 'all' | 'one'
  async function run(action: Action, id?: string): Promise<boolean> {
    if (signal.aborted || busy) return false
    busy = true
    state = { ...state, loading: true, error: '' }
    publish()
    let writing = action === 'one' || action === 'all'
    try {
      if (action === 'all') await patchAll()
      if (action === 'one' && id) {
        await client.patch(endpoint + '/' + encodeURIComponent(id) + '/read', undefined, { signal })
      }
      signal.throwIfAborted()
      writing = false
      await load(action === 'append')
      return !signal.aborted
    } catch {
      if (signal.aborted) return false
      retry = writing || action === 'append' ? () => run(action, id) : refresh
      state = { ...state, error: writing
        ? 'Không thể cập nhật trạng thái đã đọc.'
        : 'Không thể tải thông báo.' }
      return false
    } finally {
      busy = false
      if (!signal.aborted) {
        state = { ...state, loading: false }
        if (queued) {
          queued = false
          publish()
          void refresh()
        } else {
          queued = false
          publish()
        }
      }
    }
  }

  function refresh(): Promise<boolean> {
    return run('refresh')
  }

  function invalidate() {
    if (busy) queued = true
    else void refresh()
  }

  const snapshot = () => state
  return {
    userId,
    snapshot,
    refresh,
    invalidate,
    retry: () => retry(),
    more: () => state.nextCursor && run('append'),
    readAll: () => run('all'),
    read: (id: string) => {
      const row = state.notifications.find(item => item.id === id)
      if (!row || signal.aborted || busy) return false
      return row.isRead || run('one', id)
    },
    onEvent(event: unknown) {
      if (signal.aborted || !event || typeof event !== 'object') return false
      const { type, event_id: id } = event as Record<string, unknown>
      if (type !== 'MATCH_UPDATED' || typeof id !== 'string' || !id || events.has(id)) return false
      events.add(id)
      if (events.size > 1000) events.delete(events.values().next().value!)
      invalidate()
      return true
    },
    stop() {
      controller.abort()
      events.clear()
      state = initial
      if (current?.snapshot === snapshot) {
        current = undefined
        publish()
      }
    },
  }
}
