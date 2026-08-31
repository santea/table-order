import { describe, it, expect } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { CartProvider, useCart } from '@/context/CartContext'
import type { CartItem } from '@/types'

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <CartProvider>{children}</CartProvider>
)

describe('CartContext', () => {
  it('initializes with empty cart', () => {
    const { result } = renderHook(() => useCart(), { wrapper })
    expect(result.current.state.items).toHaveLength(0)
  })

  it('adds item to cart', () => {
    const { result } = renderHook(() => useCart(), { wrapper })

    const item: CartItem = {
      menuId: '1',
      name: 'Burger',
      quantity: 1,
      unitPrice: 10,
      subtotal: 10,
    }

    act(() => {
      result.current.dispatch({ type: 'ADD', payload: item })
    })

    expect(result.current.state.items).toHaveLength(1)
    expect(result.current.state.items[0]).toEqual(item)
  })

  it('removes item from cart', () => {
    const { result } = renderHook(() => useCart(), { wrapper })

    const item: CartItem = {
      menuId: '1',
      name: 'Burger',
      quantity: 1,
      unitPrice: 10,
      subtotal: 10,
    }

    act(() => {
      result.current.dispatch({ type: 'ADD', payload: item })
    })

    act(() => {
      result.current.dispatch({ type: 'REMOVE', payload: '1' })
    })

    expect(result.current.state.items).toHaveLength(0)
  })

  it('clears cart', () => {
    const { result } = renderHook(() => useCart(), { wrapper })

    act(() => {
      result.current.dispatch({
        type: 'ADD',
        payload: {
          menuId: '1',
          name: 'Burger',
          quantity: 1,
          unitPrice: 10,
          subtotal: 10,
        },
      })
    })

    act(() => {
      result.current.dispatch({ type: 'CLEAR' })
    })

    expect(result.current.state.items).toHaveLength(0)
  })
})
