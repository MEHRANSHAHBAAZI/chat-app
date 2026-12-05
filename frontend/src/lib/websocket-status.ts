import { useEffect, useState } from 'react'

export type WebSocketStatus =
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'disconnected'

let currentStatus: WebSocketStatus = 'connecting'

const listeners = new Set<(status: WebSocketStatus) => void>()

export function setWebSocketStatus(status: WebSocketStatus) {
  currentStatus = status
  listeners.forEach((listener) => listener(status))
}

export function useWebSocketStatus() {
  const [status, setStatus] = useState(currentStatus)

  useEffect(() => {
    listeners.add(setStatus)
    setStatus(currentStatus)

    return () => {
      listeners.delete(setStatus)
    }
  }, [])

  return status
}
