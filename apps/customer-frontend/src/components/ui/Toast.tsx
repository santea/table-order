'use client'

import React from 'react'
import type { Notification } from '@/context'

export function ToastContainer() {
  const context = React.useContext(
    React.createContext<{
      notifications: Notification[]
      removeNotification: (id: string) => void
    } | null>(null)
  )

  if (!context) return null

  return (
    <div className="toast-container">
      {context.notifications.map((notification) => (
        <Toast key={notification.id} notification={notification} />
      ))}
    </div>
  )
}

function Toast({ notification }: { notification: Notification }) {
  const context = React.useContext(
    React.createContext<{
      removeNotification: (id: string) => void
    } | null>(null)
  )

  const bgColors = {
    info: 'bg-info',
    success: 'bg-success',
    error: 'bg-error',
    warning: 'bg-warning',
  }

  return (
    <div
      className={`${bgColors[notification.type]} text-white px-4 py-3 rounded-lg shadow-lg flex items-center justify-between min-w-[300px] animate-fadeIn`}
    >
      <span>{notification.message}</span>
      <button
        onClick={() => context?.removeNotification(notification.id)}
        className="ml-4 text-white/80 hover:text-white"
        type="button"
        aria-label="Close notification"
      >
        ✕
      </button>
    </div>
  )
}
