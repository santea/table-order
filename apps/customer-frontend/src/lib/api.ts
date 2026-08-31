import { QueryClient } from '@tanstack/react-query'
import type { ApiError } from '@/types'

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:3001/api'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 min
      gcTime: 10 * 60 * 1000, // 10 min
      retry: 3,
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
    },
    mutations: {
      retry: 1,
    },
  },
})

export async function apiCall<T>(
  endpoint: string,
  options?: RequestInit & { sessionId?: string }
): Promise<T> {
  const { sessionId, ...fetchOptions } = options || {}

  const headers = new Headers(fetchOptions.headers)
  headers.set('Content-Type', 'application/json')
  if (sessionId) {
    headers.set('X-Session-ID', sessionId)
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...fetchOptions,
    headers,
  })

  if (!response.ok) {
    const error: ApiError = {
      code: 'API_ERROR',
      message: `HTTP ${response.status}`,
      statusCode: response.status,
    }

    try {
      const data = await response.json()
      error.details = data
    } catch {
      // Ignore JSON parse error
    }

    throw error
  }

  return response.json() as Promise<T>
}

export const API = {
  menus: {
    list: (storeId: string, categoryId?: string) =>
      apiCall(`/menus?storeId=${storeId}${categoryId ? `&categoryId=${categoryId}` : ''}`),
  },
  orders: {
    create: (sessionId: string, data: unknown) =>
      apiCall('/orders', {
        method: 'POST',
        body: JSON.stringify(data),
        sessionId,
      }),
    list: (sessionId: string) =>
      apiCall(`/orders?sessionId=${sessionId}`, { sessionId }),
    get: (orderId: string, sessionId: string) =>
      apiCall(`/orders/${orderId}`, { sessionId }),
  },
  session: {
    validate: (sessionId: string) =>
      apiCall('/session/validate', {
        method: 'POST',
        body: JSON.stringify({ sessionId }),
      }),
    init: (storeId: string, tableId: string) =>
      apiCall('/session/init', {
        method: 'POST',
        body: JSON.stringify({ storeId, tableId }),
      }),
  },
}
