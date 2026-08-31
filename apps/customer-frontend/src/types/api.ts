import type { MenuItem, Category, Order, CartItem } from './domain'

// API Request/Response Types

export interface GetMenusRequest {
  storeId: string
  categoryId?: string
}

export interface GetMenusResponse {
  menus: MenuItem[]
  categories: Category[]
}

export interface CreateOrderRequest {
  sessionId: string
  tableId: string
  items: CartItem[]
  total: number
}

export interface CreateOrderResponse {
  id: string
  status: 'pending' | 'confirmed'
  createdAt: Date
}

export interface GetOrdersRequest {
  sessionId: string
}

export interface GetOrdersResponse {
  orders: Order[]
}

export interface ValidateSessionRequest {
  sessionId: string
}

export interface ValidateSessionResponse {
  isValid: boolean
  expiresAt: Date
}

export interface InitSessionRequest {
  storeId: string
  tableId: string
}

export interface InitSessionResponse {
  sessionId: string
  expiresAt: Date
  store: {
    id: string
    name: string
  }
  table: {
    id: string
    number: string
  }
}

export interface ApiError {
  code: string
  message: string
  statusCode: number
  details?: unknown
}
