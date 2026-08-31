'use client'

import { useQuery } from '@tanstack/react-query'
import { useSession } from '@/context'
import { API } from '@/lib/api'
import { Button } from '@/components/ui/Button'
import { Order, OrderItem } from '@/types'
import Link from 'next/link'

export function OrderHistoryScreen() {
  const { session } = useSession()

  const { data, isLoading, error } = useQuery<{ orders: Order[] }>({
    queryKey: ['orders', session.sessionId],
    queryFn: async () => {
      const result = await API.orders.list(session.sessionId || '')
      return result as { orders: Order[] }
    },
    enabled: !!session.sessionId,
  })

  if (!session.sessionId) {
    return (
      <div className="text-center py-8">
        <p className="text-gray-600 dark:text-gray-400 mb-4">Session not initialized</p>
        <Link href="/init" passHref>
          <Button>Return to Setup</Button>
        </Link>
      </div>
    )
  }

  if (isLoading) return <div className="text-center py-8">Loading orders...</div>
  if (error) return <div className="text-center py-8 text-error">Error loading orders</div>

  const orders = (data?.orders as Order[]) || []

  if (orders.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600 dark:text-gray-400 mb-6">No orders yet</p>
        <Link href="/menu" passHref>
          <Button>Browse Menu</Button>
        </Link>
      </div>
    )
  }

  return (
    <div>
      <h2 className="text-3xl font-bold mb-6">Order History</h2>

      <div className="space-y-4">
        {orders.map((order) => (
          <div
            key={order.id}
            className="border rounded-lg p-4 dark:border-gray-700"
            data-testid={`order-${order.id}`}
          >
            <div className="flex items-center justify-between mb-2">
              <div>
                <p className="font-bold">Order #{order.id.slice(0, 8)}</p>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {new Date(order.createdAt).toLocaleString()}
                </p>
              </div>
              <div className="text-right">
                <p className="font-bold text-lg text-primary">${order.total.toFixed(2)}</p>
                <p className={`text-sm font-medium ${
                  order.status === 'completed' ? 'text-success' :
                  order.status === 'confirmed' ? 'text-info' :
                  'text-warning'
                }`}>
                  {order.status.toUpperCase()}
                </p>
              </div>
            </div>

            <div className="bg-gray-50 dark:bg-gray-800 rounded p-3 text-sm">
              {(order.items as unknown as OrderItem[]).map((item) => (
                <p key={item.menuId}>
                  {item.menuName} × {item.quantity} = ${item.subtotal.toFixed(2)}
                </p>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6">
        <Link href="/menu" passHref>
          <Button fullWidth>Back to Menu</Button>
        </Link>
      </div>
    </div>
  )
}
