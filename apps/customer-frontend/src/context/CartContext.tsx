'use client'

import React, { useReducer, useContext, useEffect } from 'react'
import type { CartState, CartItem } from '@/types'

type CartAction =
  | { type: 'ADD'; payload: CartItem }
  | { type: 'REMOVE'; payload: string }
  | { type: 'UPDATE_QUANTITY'; payload: { menuId: string; quantity: number } }
  | { type: 'CLEAR' }
  | { type: 'RESTORE'; payload: CartState }

const CartContext = React.createContext<{
  state: CartState
  dispatch: React.Dispatch<CartAction>
} | null>(null)

const initialState: CartState = {
  items: [],
  sessionId: '',
  lastUpdated: Date.now(),
}

function cartReducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case 'ADD': {
      const existing = state.items.find((item) => item.menuId === action.payload.menuId)
      if (existing) {
        return {
          ...state,
          items: state.items.map((item) =>
            item.menuId === action.payload.menuId
              ? {
                  ...item,
                  quantity: item.quantity + action.payload.quantity,
                  subtotal: (item.quantity + action.payload.quantity) * item.unitPrice,
                }
              : item
          ),
          lastUpdated: Date.now(),
        }
      }
      return {
        ...state,
        items: [...state.items, action.payload],
        lastUpdated: Date.now(),
      }
    }
    case 'REMOVE':
      return {
        ...state,
        items: state.items.filter((item) => item.menuId !== action.payload),
        lastUpdated: Date.now(),
      }
    case 'UPDATE_QUANTITY':
      return {
        ...state,
        items: state.items.map((item) =>
          item.menuId === action.payload.menuId
            ? {
                ...item,
                quantity: action.payload.quantity,
                subtotal: action.payload.quantity * item.unitPrice,
              }
            : item
        ),
        lastUpdated: Date.now(),
      }
    case 'CLEAR':
      return {
        ...state,
        items: [],
        lastUpdated: Date.now(),
      }
    case 'RESTORE':
      return action.payload
    default:
      return state
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(cartReducer, initialState, (init) => {
    if (typeof window === 'undefined') return init
    try {
      const stored = localStorage.getItem('cart-state')
      return stored ? JSON.parse(stored) : init
    } catch {
      return init
    }
  })

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('cart-state', JSON.stringify(state))
    }
  }, [state])

  return <CartContext.Provider value={{ state, dispatch }}>{children}</CartContext.Provider>
}

export function useCart() {
  const context = useContext(CartContext)
  if (!context) {
    throw new Error('useCart must be used within CartProvider')
  }
  return context
}
