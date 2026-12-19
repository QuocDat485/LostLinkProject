import { env } from '../../config/env'
import { ApiError } from './apiError'

export type ConnectionStatus =
  | 'DISCONNECTED'
  | 'CONNECTING'
  | 'CONNECTED'
  | 'ERROR'

interface WebSocketOptions {
  url: string
  protocols?: string[]

  onEvent: (event: unknown) => void

  onStatusChange?: (
    status: ConnectionStatus
  ) => void

  onError?: (message: string) => void
}

export class WebSocketClient {
  private socket: WebSocket | null = null

  private status: ConnectionStatus =
    'DISCONNECTED'

  private options: WebSocketOptions

  constructor(options: WebSocketOptions) {
    this.options = options
  }

  private setStatus(
    status: ConnectionStatus
  ) {
    this.status = status

    this.options.onStatusChange?.(status)
  }

  getStatus() {
    return this.status
  }

  // ================= CONNECT =================

  connect() {
    if (
      this.socket?.readyState === WebSocket.OPEN ||
      this.socket?.readyState === WebSocket.CONNECTING
    ) {
      return
    }

    const configuredUrl =
      env.wsUrl

    if (!configuredUrl) {
      throw new ApiError(
        'Chưa cấu hình WebSocket URL.',
        undefined,
        'WS_NOT_CONFIGURED'
      )
    }

    let target: URL
    let expected: URL

    try {
      target = new URL(this.options.url)
      expected = new URL(configuredUrl)
    } catch {
      throw new ApiError(
        'WebSocket URL không hợp lệ.',
        undefined,
        'INVALID_WS_URL'
      )
    }

    if (
      target.protocol !== 'wss:' ||
      target.origin !== expected.origin ||
      target.pathname !== expected.pathname ||
      target.username ||
      target.password
    ) {
      throw new ApiError(
        'Địa chỉ WebSocket không được phép.',
        undefined,
        'INVALID_WS_TARGET'
      )
    }

    this.disconnect()
    this.setStatus('CONNECTING')

    let socket: WebSocket

    try {
      socket = new WebSocket(
        this.options.url,
        this.options.protocols
      )
    } catch {
      this.setStatus('ERROR')

      throw new ApiError(
        'Không thể khởi tạo WebSocket.',
        undefined,
        'WS_CONNECTION_FAILED'
      )
    }

    this.socket = socket

    socket.onopen = () => {
      if (this.socket !== socket) return

      this.setStatus('CONNECTED')
    }

    socket.onmessage = (event) => {
      if (this.socket !== socket) return

      if (typeof event.data !== 'string') {
        return
      }

      let payload: unknown

      try {
        payload = JSON.parse(event.data)
      } catch {
        this.options.onError?.(
          'Dữ liệu WebSocket không hợp lệ.'
        )

        return
      }

      this.options.onEvent(payload)
    }

    socket.onerror = () => {
      if (this.socket !== socket) return

      this.setStatus('ERROR')

      this.options.onError?.(
        'Kết nối WebSocket gặp lỗi.'
      )
    }

    socket.onclose = () => {
      if (this.socket !== socket) return

      this.socket = null
      this.setStatus('DISCONNECTED')
    }
  }

  // ================= SEND =================

  send(payload: Record<string, unknown>) {
    if (
      !this.socket ||
      this.socket.readyState !== WebSocket.OPEN
    ) {
      throw new ApiError(
        'WebSocket chưa được kết nối.',
        undefined,
        'WS_NOT_CONNECTED'
      )
    }

    this.socket.send(
      JSON.stringify(payload)
    )
  }

  // ================= DISCONNECT =================

  disconnect() {
    const socket = this.socket

    this.socket = null

    if (socket) {
      socket.onopen = null
      socket.onmessage = null
      socket.onerror = null
      socket.onclose = null

      if (
        socket.readyState === WebSocket.OPEN ||
        socket.readyState === WebSocket.CONNECTING
      ) {
        socket.close()
      }
    }

    this.setStatus('DISCONNECTED')
  }
}
