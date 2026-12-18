import { useEffect } from 'react'

import { useAuth } from '../../context/auth-context'

import { env } from '../../config/env'

import { aiClient } from '../../services/api/aiClient'

import { WebSocketClient } from '../../services/api/websocketClient'

import {
  startHistory,
} from '../../services/notificationService'

export default function RealtimeNotifications() {
  const {
    user,
    isAdmin,
    isAuthenticated,
  } = useAuth()

  const userId = user?.userId

  useEffect(() => {
    if (
      !isAuthenticated ||
      !userId ||
      isAdmin
    ) {
      return
    }

    let stopped = false
    let busy = false

    let client: WebSocketClient | null = null

    let openedAt = 0
    let failures = 0
    let nextAttemptAt = 0

    const history = startHistory(userId, aiClient)
    const controller = new AbortController()

    // ================= CONNECT =================

    async function connect() {
      if (
        !env.wsUrl ||
        stopped ||
        busy ||
        failures >= 5
      ) {
        return
      }

      busy = true

      try {
        client?.disconnect()
        client = null

        // Request a single-use WebSocket ticket.

        const response = await aiClient.post(
          '/ui/ws-ticket', undefined, { signal: controller.signal }
        )

        const ticket = response.data?.ticket

        if (typeof ticket !== 'string' || !ticket) {
          throw new Error(
            'Invalid WebSocket ticket'
          )
        }

        if (stopped) return

        const url = new URL(env.wsUrl)

        url.searchParams.set(
          'ticket',
          ticket
        )

        openedAt = Date.now()

        client = new WebSocketClient({

          url: url.toString(),

          onEvent: history.onEvent,

          onStatusChange: status => {
            if (stopped) return

            if (status === 'CONNECTED') {

              failures = 0
              nextAttemptAt = 0

              openedAt = Date.now()

              // Cover events missed between the initial GET and socket opening.
              history.invalidate()
            }

            if (status === 'ERROR') {

              failures += 1

              nextAttemptAt =
                Date.now() + 15_000
            }
          },

          onError: () => {
            console.warn(
              'LostLink WebSocket: CONNECTION ERROR'
            )
          },
        })

        client.connect()

      } catch {
        if (stopped) return
        failures += 1

        nextAttemptAt =
          Date.now() + 15_000

        console.warn(
          'LostLink WebSocket: UNAVAILABLE'
        )

      } finally {
        busy = false
      }
    }

    function online() {
      failures = 0
      history.invalidate()
      if (!client || ['ERROR', 'DISCONNECTED'].includes(client.getStatus())) {
        void connect()
      }
    }

    window.addEventListener('online', online)
    void connect()

    // ================= RECONNECT =================

    const timer = window.setInterval(() => {
      if (
        !env.wsUrl ||
        stopped ||
        busy ||
        failures >= 5 ||
        Date.now() < nextAttemptAt
      ) {
        return
      }

      const status = client?.getStatus()

      const shouldReconnect =
        !client ||
        status === 'DISCONNECTED' ||
        status === 'ERROR' ||
        Date.now() - openedAt >= 240_000

      if (shouldReconnect) {
        void connect()
      }

    }, 15_000)

    // ================= CLEANUP =================

    return () => {
      stopped = true
      controller.abort()
      history.stop()
      window.removeEventListener('online', online)

      window.clearInterval(timer)

      client?.disconnect()

      client = null
    }

  }, [
    userId,
    isAdmin,
    isAuthenticated,
  ])

  return null
}
