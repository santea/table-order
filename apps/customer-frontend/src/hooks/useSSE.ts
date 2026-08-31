'use client'

import { useEffect, useRef, useState } from 'react'

export function useSSE(
  url: string | null,
  onMessage: (data: unknown) => void
) {
  const [connected, setConnected] = useState(true)
  const [retryCount, setRetryCount] = useState(0)
  const eventSourceRef = useRef<EventSource | null>(null)
  const timeoutRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    if (!url) return

    let isMounted = true
    const MAX_RETRIES = 8

    function connect() {
      if (!isMounted || !url) return

      try {
        const eventSource = new EventSource(url as string)
        eventSourceRef.current = eventSource

        if (isMounted) setConnected(true)

        eventSource.addEventListener('message', (event) => {
          try {
            const data = JSON.parse(event.data)
            onMessage(data)
          } catch (error) {
            console.error('SSE parse error:', error)
          }
        })

        eventSource.addEventListener('error', () => {
          eventSource.close()
          if (isMounted) setConnected(false)

          if (retryCount < MAX_RETRIES) {
            const delay = Math.min(1000 * Math.pow(2, retryCount), 30000)
            setRetryCount((prev) => prev + 1)
            timeoutRef.current = setTimeout(connect, delay)
          }
        })
      } catch (error) {
        console.error('SSE connection error:', error)
      }
    }

    connect()

    return () => {
      isMounted = false
      eventSourceRef.current?.close()
      if (timeoutRef.current) clearTimeout(timeoutRef.current)
    }
  }, [url, onMessage, retryCount])

  return { connected, retryCount }
}
