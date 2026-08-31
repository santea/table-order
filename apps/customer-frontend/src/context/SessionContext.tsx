'use client'

import React, { useState, useContext, useEffect } from 'react'

interface SessionState {
  sessionId: string | null
  storeId: string | null
  tableId: string | null
  expiresAt: number | null
  isValid: boolean
}

const SessionContext = React.createContext<{
  session: SessionState
  setSession: (session: SessionState) => void
} | null>(null)

const initialState: SessionState = {
  sessionId: null,
  storeId: null,
  tableId: null,
  expiresAt: null,
  isValid: false,
}

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<SessionState>(initialState)

  useEffect(() => {
    if (typeof window === 'undefined') return

    try {
      const stored = localStorage.getItem('session-state')
      if (stored) {
        const parsed = JSON.parse(stored)
        setSession(parsed)
      }
    } catch {
      // Ignore
    }
  }, [])

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('session-state', JSON.stringify(session))
    }
  }, [session])

  return (
    <SessionContext.Provider value={{ session, setSession }}>
      {children}
    </SessionContext.Provider>
  )
}

export function useSession() {
  const context = useContext(SessionContext)
  if (!context) {
    throw new Error('useSession must be used within SessionProvider')
  }
  return context
}
