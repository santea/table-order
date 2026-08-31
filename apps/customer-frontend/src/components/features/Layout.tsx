'use client'

import { useNetworkStatus } from '@/hooks'

export function Layout({ children }: { children: React.ReactNode }) {
  const { isOnline } = useNetworkStatus()

  return (
    <div className="flex flex-col min-h-screen bg-white dark:bg-gray-900">
      <header className="bg-primary text-white shadow-sm sticky top-0 z-10">
        <div className="container mx-auto px-4 py-3 flex items-center justify-between">
          <h1 className="text-2xl font-bold">Table Order</h1>
          <div className={`px-3 py-1 rounded-full text-sm ${isOnline ? 'bg-success' : 'bg-warning'}`}>
            {isOnline ? '✓ Online' : '⚠ Offline'}
          </div>
        </div>
      </header>

      <main className="flex-1 container mx-auto px-4 py-6">{children}</main>

      <footer className="bg-gray-100 dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 mt-auto">
        <div className="container mx-auto px-4 py-4 text-center text-sm text-gray-600 dark:text-gray-400">
          <p>© 2026 Table Order. All rights reserved.</p>
        </div>
      </footer>
    </div>
  )
}
