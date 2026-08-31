// Domain Models

export interface MenuItem {
  id: string
  storeId: string
  categoryId: string
  name: string
  description: string
  price: number
  imageUrl?: string
  available: boolean
  createdAt: Date
  updatedAt: Date
}

export interface Category {
  id: string
  storeId: string
  name: string
  displayOrder: number
}

export interface CartItem {
  menuId: string
  name: string
  quantity: number
  unitPrice: number
  subtotal: number
}

export interface CartState {
  items: CartItem[]
  sessionId: string
  lastUpdated: number
}

export interface Order {
  id: string
  sessionId: string
  tableId: string
  items: CartItem[]
  total: number
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled'
  createdAt: Date
  completedAt?: Date
  cancelledAt?: Date
}

export interface OrderItem {
  menuId: string
  menuName: string
  quantity: number
  unitPrice: number
  subtotal: number
}

export interface TableSession {
  id: string
  storeId: string
  tableId: string
  createdAt: Date
  expiresAt: Date
}

export interface Store {
  id: string
  name: string
  address: string
  timezone: string
}

export interface SSEMessage {
  type: string
  data: unknown
  timestamp: number
}

export interface MenuUpdateEvent {
  type: 'menu-updated'
  menuId: string
  changes: Partial<MenuItem>
}

export interface OrderStatusEvent {
  type: 'order-status'
  orderId: string
  status: Order['status']
  updatedAt: Date
}

export interface ErrorResponse {
  code: string
  message: string
  details?: unknown
}
