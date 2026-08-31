'use client'

import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { useCart, useSession, useNotification } from '@/context'
import { API } from '@/lib/api'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

export function CartScreen() {
  const { state, dispatch } = useCart()
  const { session } = useSession()
  const { success, error } = useNotification()
  const router = useRouter()
  const [isConfirming, setIsConfirming] = useState(false)

  const mutation = useMutation({
    mutationFn: () =>
      API.orders.create(session.sessionId || '', {
        sessionId: session.sessionId,
        tableId: session.tableId,
        items: state.items,
        total: total,
      }),
    onSuccess: () => {
      success('Order created successfully!')
      dispatch({ type: 'CLEAR' })
      setIsConfirming(false)
      setTimeout(() => router.push('/history'), 1000)
    },
    onError: (err: any) => {
      error(`Failed to create order: ${err.message}`)
    },
  })

  const total = state.items.reduce((sum, item) => sum + item.subtotal, 0)

  if (state.items.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600 dark:text-gray-400 mb-6">Your cart is empty</p>
        <Link href="/menu" passHref>
          <Button>Back to Menu</Button>
        </Link>
      </div>
    )
  }

  return (
    <div>
      <h2 className="text-3xl font-bold mb-6">Cart</h2>

      <div className="space-y-4 mb-6">
        {state.items.map((item) => (
          <div
            key={item.menuId}
            className="border rounded-lg p-4 dark:border-gray-700 flex items-center justify-between"
            data-testid={`cart-item-${item.menuId}`}
          >
            <div className="flex-1">
              <h3 className="font-bold">{item.name}</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                ${item.unitPrice} × {item.quantity} = ${item.subtotal}
              </p>
            </div>
            <div className="flex gap-2">
              <input
                type="number"
                min="1"
                value={item.quantity}
                onChange={(e) =>
                  dispatch({
                    type: 'UPDATE_QUANTITY',
                    payload: { menuId: item.menuId, quantity: parseInt(e.target.value) },
                  })
                }
                className="w-16 p-1 border rounded dark:bg-gray-800"
                data-testid={`quantity-input-${item.menuId}`}
              />
              <Button
                variant="danger"
                size="sm"
                onClick={() => dispatch({ type: 'REMOVE', payload: item.menuId })}
                data-testid={`remove-btn-${item.menuId}`}
              >
                Remove
              </Button>
            </div>
          </div>
        ))}
      </div>

      <div className="border-t pt-4 mb-6">
        <div className="flex justify-between items-center text-xl font-bold">
          <span>Total:</span>
          <span className="text-primary">${total.toFixed(2)}</span>
        </div>
      </div>

      <div className="flex gap-4">
        <Link href="/menu" passHref>
          <Button variant="secondary" fullWidth>
            Back to Menu
          </Button>
        </Link>
        <Button
          fullWidth
          isLoading={mutation.isPending}
          onClick={() => setIsConfirming(true)}
          data-testid="confirm-order-btn"
        >
          Place Order
        </Button>
      </div>

      <Modal isOpen={isConfirming} onClose={() => setIsConfirming(false)} title="Confirm Order">
        <div className="space-y-4">
          <p>Are you sure you want to place this order for ${total.toFixed(2)}?</p>
          <div className="flex gap-4">
            <Button
              variant="secondary"
              fullWidth
              onClick={() => setIsConfirming(false)}
            >
              Cancel
            </Button>
            <Button
              fullWidth
              isLoading={mutation.isPending}
              onClick={() => mutation.mutate()}
              data-testid="confirm-modal-submit"
            >
              Confirm
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
