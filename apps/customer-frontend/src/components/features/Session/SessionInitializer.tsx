'use client'

import { useState, useEffect } from 'react'
import { useMutation } from '@tanstack/react-query'
import { useSession, useNotification } from '@/context'
import { API } from '@/lib/api'
import { Button } from '@/components/ui/Button'
import { useRouter } from 'next/navigation'

export function SessionInitializer() {
  const [storeId, setStoreId] = useState('')
  const [tableId, setTableId] = useState('')
  const { setSession } = useSession()
  const { error } = useNotification()
  const router = useRouter()

  // Auto-fill from URL params if available
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const store = params.get('store')
    const table = params.get('table')
    if (store) setStoreId(store)
    if (table) setTableId(table)
  }, [])

  const mutation = useMutation({
    mutationFn: () => API.session.init(storeId, tableId),
    onSuccess: (data: any) => {
      setSession({
        sessionId: data.sessionId,
        storeId: data.store.id,
        tableId: data.table.id,
        expiresAt: new Date(data.expiresAt).getTime(),
        isValid: true,
      })
      router.push('/menu')
    },
    onError: (err: any) => {
      error(`Failed to initialize session: ${err.message}`)
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (storeId && tableId) {
      mutation.mutate()
    }
  }

  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-8 max-w-md w-full">
        <h1 className="text-3xl font-bold mb-2">Table Order</h1>
        <p className="text-gray-600 dark:text-gray-400 mb-6">Initialize your session</p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">Store ID</label>
            <input
              type="text"
              value={storeId}
              onChange={(e) => setStoreId(e.target.value)}
              placeholder="Enter store ID"
              className="w-full p-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600"
              data-testid="store-id-input"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Table ID</label>
            <input
              type="text"
              value={tableId}
              onChange={(e) => setTableId(e.target.value)}
              placeholder="Enter table ID"
              className="w-full p-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600"
              data-testid="table-id-input"
              required
            />
          </div>

          <Button
            type="submit"
            fullWidth
            size="lg"
            isLoading={mutation.isPending}
            data-testid="init-submit"
          >
            Start Ordering
          </Button>
        </form>
      </div>
    </div>
  )
}
