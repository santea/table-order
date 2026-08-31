'use client'

import React, { useContext, useCallback, useState } from 'react'

export interface Notification {
  id: string
  message: string
  type: 'info' | 'success' | 'error' | 'warning'
  duration?: number
}

const NotificationContext = React.createContext<{
  notifications: Notification[]
  addNotification: (notification: Omit<Notification, 'id'>) => void
  removeNotification: (id: string) => void
} | null>(null)

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const [notifications, setNotifications] = useState<Notification[]>([])

  const removeNotification = useCallback((id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id))
  }, [])

  const addNotification = useCallback((notification: Omit<Notification, 'id'>) => {
    const id = Math.random().toString(36).substr(2, 9)
    const duration = notification.duration ?? 3000

    setNotifications((prev) => [...prev, { ...notification, id }])

    if (duration > 0) {
      setTimeout(() => {
        removeNotification(id)
      }, duration)
    }
  }, [removeNotification])

  return (
    <NotificationContext.Provider value={{ notifications, addNotification, removeNotification }}>
      {children}
    </NotificationContext.Provider>
  )
}

export function useNotification() {
  const context = useContext(NotificationContext)
  if (!context) {
    throw new Error('useNotification must be used within NotificationProvider')
  }

  return {
    info: (message: string) =>
      context.addNotification({ message, type: 'info' }),
    success: (message: string) =>
      context.addNotification({ message, type: 'success' }),
    error: (message: string) =>
      context.addNotification({ message, type: 'error' }),
    warning: (message: string) =>
      context.addNotification({ message, type: 'warning' }),
  }
}
