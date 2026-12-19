import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../../context/auth-context'
import { env } from '../../config/env'
import { aiClient } from '../../services/api/aiClient'
import { startRealtimeConnection } from '../../services/api/realtimeConnection'
import { startHistory } from '../../services/notificationService'
import { aiMatchKey } from '../../services/aiReportService'

export default function RealtimeNotifications() {
  const { user, isAdmin, isAuthenticated } = useAuth()
  const userId = user?.userId
  const cache = useQueryClient()

  useEffect(() => {
    if (!isAuthenticated || !userId || isAdmin) return

    const history = startHistory(userId, aiClient)
    let stopped = false
    async function refreshMatches() {
      // An event may arrive while an initial request is still in flight.
      await cache.cancelQueries({ queryKey: aiMatchKey })
      if (!stopped) await cache.invalidateQueries({ queryKey: aiMatchKey })
    }
    function sync() {
      history.invalidate()
      void refreshMatches()
    }
    const stopConnection = startRealtimeConnection({
      api: aiClient,
      url: env.wsUrl,
      onEvent: event => {
        if (history.onEvent(event)) void refreshMatches()
      },
      onConnected: sync,
      onOnline: sync,
    })
    return () => {
      stopped = true
      stopConnection()
      history.stop()
    }
  }, [userId, isAdmin, isAuthenticated, cache])

  return null
}
