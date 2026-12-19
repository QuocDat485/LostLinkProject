import { WebSocketClient } from './websocketClient'
import type { AxiosInstance } from 'axios'

interface RealtimeOptions {
  api: AxiosInstance
  url: string
  onEvent: (event: unknown) => void
  onConnected: () => void
  onOnline: () => void
}

// One connection and one pending ticket per authenticated lifetime.
export function startRealtimeConnection({ api, url, onEvent, onConnected, onOnline }: RealtimeOptions) {
  let stopped = false
  let generation = 0
  let failures = 0
  let client: WebSocketClient | undefined
  let ticketRequest: AbortController | undefined
  let timer: ReturnType<typeof setTimeout> | undefined
  let handshake: ReturnType<typeof setTimeout> | undefined

  function clearConnection() {
    generation++
    clearTimeout(timer)
    clearTimeout(handshake)
    timer = undefined
    handshake = undefined
    ticketRequest?.abort()
    ticketRequest = undefined
    client?.disconnect()
    client = undefined
  }

  function retry(attempt: number) {
    if (stopped || attempt !== generation) return
    clearConnection()
    if (!navigator.onLine) return
    const delay = Math.min(30_000, 1_000 * 2 ** Math.min(failures++, 5))
    timer = setTimeout(() => { timer = undefined; void connect() }, delay)
  }

  async function connect() {
    if (stopped || !url || !navigator.onLine || ticketRequest || client || timer) return
    const attempt = ++generation
    const controller = new AbortController()
    ticketRequest = controller
    try {
      const response = await api.post('/ui/ws-ticket', undefined, { signal: controller.signal })
      if (stopped || attempt !== generation) return
      const ticket = response.data?.ticket
      if (typeof ticket !== 'string' || !ticket) throw new Error('Invalid WebSocket ticket')
      const target = new URL(url)
      target.searchParams.set('ticket', ticket)
      client = new WebSocketClient({
        url: target.toString(),
        onEvent: event => { if (!stopped && attempt === generation) onEvent(event) },
        onStatusChange: status => {
          if (stopped || attempt !== generation) return
          if (status === 'CONNECTED') {
            clearTimeout(handshake)
            handshake = undefined
            failures = 0
            onConnected()
          } else if (status === 'ERROR' || status === 'DISCONNECTED') {
            // WebSocketClient emits DISCONNECTED before CONNECTING on startup.
            if (status === 'ERROR' || !ticketRequest) retry(attempt)
          }
        },
      })
      handshake = setTimeout(() => retry(attempt), 15_000)
      client.connect()
    } catch {
      retry(attempt)
    } finally {
      if (ticketRequest === controller) ticketRequest = undefined
    }
  }

  function offline() { clearConnection() }
  function online() {
    if (stopped) return
    failures = 0
    onOnline()
    if (client || ticketRequest) return
    clearTimeout(timer)
    timer = undefined
    void connect()
  }

  window.addEventListener('offline', offline)
  window.addEventListener('online', online)
  void connect()

  return () => {
    stopped = true
    window.removeEventListener('offline', offline)
    window.removeEventListener('online', online)
    clearConnection()
  }
}
