# Unit 1: Customer Frontend - NFR Design Patterns

**Unit**: Customer Frontend (Next.js)  
**Date**: 2026-08-31  
**Status**: FINALIZED

---

## Executive Summary

Unit 1 NFR Design applies **industry-standard resilience, performance, and security patterns** to achieve the non-functional requirements established. The design prioritizes **optimistic UI updates** combined with **aggressive SSE reconnection**, **strategic performance optimization**, and **layered security**.

---

## 1. Resilience Patterns

### 1.1 Hybrid Resilience (Optimistic + Pessimistic)

**Strategy**: Optimistic for cart operations, pessimistic for order submission.

**Rationale**: 
- Cart changes are low-risk (user can easily revise) → optimistic improves UX
- Order submission is high-risk (money, commitment) → pessimistic prevents errors

**Implementation Pattern**:

```typescript
// Optimistic: Cart operations
const useAddToCart = () => {
  const [cart, setCart] = useContext(CartContext)
  const mutation = useMutation({
    mutationFn: (item: CartItem) => 
      fetch('/api/cart/add', { method: 'POST', body: JSON.stringify(item) }),
    onMutate: (newItem) => {
      // Update UI immediately (optimistic)
      setCart(prev => [...prev, newItem])
    },
    onError: (error, newItem) => {
      // Rollback on error
      setCart(prev => prev.filter(item => item.id !== newItem.id))
      toast.error('Failed to add item')
    },
  })
  return mutation
}

// Pessimistic: Order submission
const useCreateOrder = () => {
  const [isLoading, setLoading] = useState(false)
  const mutation = useMutation({
    mutationFn: (order: Order) => {
      setLoading(true)
      return fetch('/api/orders', { method: 'POST', body: JSON.stringify(order) })
        .then(r => r.json())
        .finally(() => setLoading(false))
    },
    onSuccess: (result) => {
      // Only update UI after confirmation
      setOrderId(result.id)
      toast.success('Order created!')
    },
    onError: (error) => {
      toast.error('Order failed. Please try again.')
    },
  })
  return mutation
}
```

**Trade-offs**:
- ✅ Fast cart UX for common operations
- ✅ Safe order submission prevents double-orders
- ⚠️ Cart might temporarily show wrong state if network fails
- Resolution: Server reconciles on retry; user sees correct state eventually

---

### 1.2 SSE Auto-Reconnection Pattern

**Strategy**: Exponential backoff with visible disconnection indicator.

**Implementation Pattern**:

```typescript
// src/hooks/useSSE.ts
export function useSSE(url: string | null, onMessage: (data: unknown) => void) {
  const [connected, setConnected] = useState(true)
  const [retryCount, setRetryCount] = useState(0)
  
  useEffect(() => {
    if (!url) return
    
    let eventSource: EventSource | null = null
    let reconnectTimeout: NodeJS.Timeout | null = null
    const MAX_RETRIES = 8
    
    function connect() {
      try {
        eventSource = new EventSource(url)
        setConnected(true)
        setRetryCount(0)
        
        eventSource.addEventListener('message', (event) => {
          try {
            const data = JSON.parse(event.data)
            onMessage(data)
          } catch (e) {
            console.error('SSE parse error:', e)
          }
        })
        
        eventSource.addEventListener('error', () => {
          eventSource?.close()
          setConnected(false)
          
          if (retryCount < MAX_RETRIES) {
            // Exponential backoff: 1s, 2s, 4s, 8s, ..., max 30s
            const delay = Math.min(1000 * Math.pow(2, retryCount), 30000)
            setRetryCount(prev => prev + 1)
            reconnectTimeout = setTimeout(connect, delay)
          }
        })
      } catch (error) {
        console.error('SSE connection error:', error)
      }
    }
    
    connect()
    
    return () => {
      eventSource?.close()
      if (reconnectTimeout) clearTimeout(reconnectTimeout)
    }
  }, [url, onMessage])
  
  return { connected, retryCount }
}

// Usage: Show connectivity status
export function ConnectionIndicator() {
  const { connected } = useSSE('/api/stream/updates', onUpdate)
  
  return (
    <div className={`connection-badge ${connected ? 'green' : 'red'}`}>
      {connected ? '✓ Live' : '⚠ Reconnecting...'}
    </div>
  )
}
```

**Rationale**:
- Exponential backoff reduces server load during outages
- Visible indicator reassures user that system is aware of issue
- Silent auto-retry (no modals) keeps UX smooth

---

### 1.3 Session State Conflict Resolution

**Strategy**: Preserve local state and create new session on expiry.

**Implementation Pattern**:

```typescript
// src/hooks/useSession.ts
export function useSession() {
  const [session, setSession] = useState(getStoredSession)
  const [cartItems, setCartItems] = useState(getStoredCart)
  
  useEffect(() => {
    // On app init, verify session validity
    validateSession(session.id)
      .catch(() => {
        // Session expired
        const newSessionId = createNewSession()
        localStorage.setItem('sessionId', newSessionId)
        localStorage.setItem('sessionExpiry', Date.now() + 16 * 60 * 60 * 1000)
        
        // Keep cart items (recovery)
        toast.info('Session recovered. Your cart is preserved.')
      })
  }, [])
  
  return { session, cartItems }
}
```

**Rationale**:
- Users don't lose cart work on session expiry
- New session transparently created (no UI friction)
- Server validates actual session existence on next API call

---

### 1.4 Queued Order Submission on Network Recovery

**Strategy**: Queue failed orders, auto-retry on reconnection.

**Implementation Pattern**:

```typescript
// src/hooks/useQueuedOrderSubmission.ts
export function useQueuedOrderSubmission() {
  const [queue, setQueue] = useState<Order[]>([])
  
  const submitOrder = async (order: Order) => {
    // Try immediate submit
    try {
      const result = await fetch('/api/orders', {
        method: 'POST',
        body: JSON.stringify(order)
      }).then(r => {
        if (!r.ok) throw new Error(r.statusText)
        return r.json()
      })
      
      toast.success('Order created!')
      return result
    } catch (error) {
      // Queue for later retry
      const queuedOrder = { ...order, queuedAt: Date.now() }
      setQueue(prev => [...prev, queuedOrder])
      localStorage.setItem('orderQueue', JSON.stringify([...queue, queuedOrder]))
      
      toast.info('Order queued. Will retry when connection is restored.')
      return null
    }
  }
  
  // Retry queued orders on reconnection
  useEffect(() => {
    window.addEventListener('online', async () => {
      for (const order of queue) {
        try {
          await fetch('/api/orders', {
            method: 'POST',
            body: JSON.stringify(order)
          })
          setQueue(prev => prev.filter(o => o.queuedAt !== order.queuedAt))
        } catch (e) {
          console.warn('Retry failed for order:', order.id)
        }
      }
    })
  }, [queue])
  
  return { submitOrder, queue }
}
```

---

## 2. Performance Patterns

### 2.1 Strategic Memoization Pattern

**Strategy**: Memoize heavy components (cart totals, order list), leave simple components unoptimized.

**Implementation Pattern**:

```typescript
// Memoize expensive calculations
const CartTotal = React.memo(({ items }: { items: CartItem[] }) => {
  const total = useMemo(
    () => items.reduce((sum, item) => sum + item.subtotal, 0),
    [items]
  )
  return <div>{total}</div>
}, (prevProps, nextProps) => {
  // Custom equality: only re-render if items array content changes
  return JSON.stringify(prevProps.items) === JSON.stringify(nextProps.items)
})

// Memoize event handlers to prevent child re-renders
export function MenuList({ items, onAdd }: { items: MenuItem[], onAdd: (id: string) => void }) {
  const handleAdd = useCallback((id: string) => {
    onAdd(id)
  }, [onAdd])
  
  return (
    <div>
      {items.map(item => (
        <MenuItem key={item.id} item={item} onAdd={handleAdd} />
      ))}
    </div>
  )
}

// Leave simple components unmemoized (not worth it)
const MenuItemDetail = ({ item }: { item: MenuItem }) => (
  <div>
    <h3>{item.name}</h3>
    <p>{item.description}</p>
  </div>
)
```

**Trade-offs**:
- ✅ Reduces re-renders for heavy calculations
- ✅ Prevents child components from unnecessary renders
- ⚠️ Over-memoization adds complexity
- Solution: Memoize only components with measurable performance impact

---

### 2.2 Image Lazy-Loading Pattern

**Strategy**: Lazy-load menu images as user scrolls.

**Implementation Pattern**:

```typescript
// src/components/MenuItemImage.tsx
import Image from 'next/image'
import { useState, useEffect, useRef } from 'react'

export function MenuItemImage({ src, alt }: { src: string; alt: string }) {
  const [isVisible, setVisible] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  
  useEffect(() => {
    if (!ref.current) return
    
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setVisible(true)
        observer.unobserve(entry.target)
      }
    }, { threshold: 0.1 })
    
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [])
  
  return (
    <div ref={ref} className="image-container">
      {isVisible ? (
        <Image
          src={src}
          alt={alt}
          width={200}
          height={150}
          priority={false}
        />
      ) : (
        <div className="image-placeholder" />
      )}
    </div>
  )
}
```

**Rationale**:
- Only loads images visible in viewport
- Reduces initial page load time
- Improves perceived performance

---

### 2.3 SSE Message Batching Pattern

**Strategy**: Collect SSE updates within 100ms window, apply batch updates.

**Implementation Pattern**:

```typescript
export function useBatchedSSE(url: string | null, onBatchUpdate: (batch: unknown[]) => void) {
  const batchRef = useRef<unknown[]>([])
  const timerRef = useRef<NodeJS.Timeout | null>(null)
  
  const { connected } = useSSE(url, (message) => {
    batchRef.current.push(message)
    
    // Clear previous timer
    if (timerRef.current) clearTimeout(timerRef.current)
    
    // Wait 100ms for more messages, then apply batch
    timerRef.current = setTimeout(() => {
      if (batchRef.current.length > 0) {
        onBatchUpdate(batchRef.current)
        batchRef.current = []
      }
    }, 100)
  })
  
  return { connected }
}

// Usage: Batch menu updates
useBatchedSSE('/api/stream/menu-updates', (batch) => {
  // Apply all menu changes at once (single re-render)
  queryClient.setQueryData(
    ['menus'],
    (old: MenuItem[]) => applyMenuUpdates(old, batch)
  )
})
```

**Benefits**:
- Reduces UI flicker on rapid SSE updates
- Single re-render for multiple changes
- Improves perceived smoothness

---

## 3. Security Patterns

### 3.1 Layered XSS Prevention

**Strategy**: Output escaping (default React) + CSP headers + selective input sanitization.

**Implementation Pattern**:

```typescript
// ✅ Safe: React auto-escapes by default
const SafeMenuDetail = ({ item }: { item: MenuItem }) => (
  <div>
    <h3>{item.name}</h3> {/* Auto-escaped */}
    <p>{item.description}</p> {/* Auto-escaped */}
  </div>
)

// ❌ Unsafe: Never use dangerouslySetInnerHTML
const UnsafeMenuDetail = ({ item }: { item: MenuItem }) => (
  <div dangerouslySetInnerHTML={{ __html: item.description }} />
)

// For user-entered content (if any), use DOMPurify
import DOMPurify from 'dompurify'

const UserContent = ({ content }: { content: string }) => (
  <div>{DOMPurify.sanitize(content)}</div>
)

// CSP Header (via Next.js)
// next.config.js
const securityHeaders = [
  {
    key: 'Content-Security-Policy',
    value: "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:"
  }
]

module.exports = {
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }]
  }
}
```

**Layers**:
1. **Output Escaping** (default): React JSX auto-escapes all values
2. **CSP Headers**: Block inline scripts and external script sources
3. **Input Sanitization** (selective): DOMPurify for user-entered content

---

### 3.2 Dual Session Validation Pattern

**Strategy**: Local validation + server validation (server is source of truth).

**Implementation Pattern**:

```typescript
// Local validation (quick check)
export function isSessionValid(): boolean {
  const sessionId = localStorage.getItem('sessionId')
  const expiry = parseInt(localStorage.getItem('sessionExpiry') || '0')
  
  return sessionId && expiry > Date.now()
}

// Server validation (authoritative)
export async function validateSessionWithServer(sessionId: string) {
  const response = await fetch('/api/session/validate', {
    method: 'POST',
    body: JSON.stringify({ sessionId })
  })
  
  if (response.status === 401) {
    // Session invalid on server
    localStorage.removeItem('sessionId')
    return false
  }
  
  return response.ok
}

// In API call wrapper:
export async function apiCall(endpoint: string, options: RequestInit) {
  // Quick local check first
  if (!isSessionValid()) {
    return { error: 'Session expired' }
  }
  
  // Make API call; server validates too
  const response = await fetch(endpoint, {
    ...options,
    headers: {
      ...options.headers,
      'X-Session-ID': localStorage.getItem('sessionId') || ''
    }
  })
  
  if (response.status === 401) {
    // Server says invalid; clear localStorage
    localStorage.removeItem('sessionId')
    // Redirect to login/init
  }
  
  return response
}
```

**Rationale**:
- Local validation prevents unnecessary API calls
- Server validation catches tampered/stale tokens
- Dual layer provides security + performance

---

## 4. Logical Components & Infrastructure

### 4.1 Multi-Level Error Boundaries

**Strategy**: Granular boundaries per feature + top-level safety net.

**Implementation Pattern**:

```typescript
// src/components/ErrorBoundary.tsx
class ErrorBoundary extends React.Component {
  state = { hasError: false, error: null }
  
  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }
  
  componentDidCatch(error, info) {
    console.error('Error caught:', error, info)
    logToErrorTracking(error)
  }
  
  render() {
    if (this.state.hasError) {
      return <ErrorFallback error={this.state.error} />
    }
    return this.props.children
  }
}

// Usage: Multiple boundaries
export function App() {
  return (
    <ErrorBoundary> {/* Top-level safety net */}
      <ErrorBoundary> {/* Menu feature */}
        <MenuScreen />
      </ErrorBoundary>
      
      <ErrorBoundary> {/* Cart feature */}
        <CartScreen />
      </ErrorBoundary>
      
      <ErrorBoundary> {/* Order feature */}
        <OrderScreen />
      </ErrorBoundary>
    </ErrorBoundary>
  )
}

// Fallback UI
function ErrorFallback({ error }: { error: Error }) {
  return (
    <div className="error-container">
      <h2>Something went wrong</h2>
      <p>{error.message}</p>
      <button onClick={() => window.location.reload()}>Reload</button>
    </div>
  )
}
```

**Benefit**: If one feature crashes, others continue working.

---

### 4.2 Auto-Persisting State Pattern

**Strategy**: Auto-save cart to localStorage on every change.

**Implementation Pattern**:

```typescript
// src/context/CartContext.tsx
export function CartProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(cartReducer, initialState, init)
  
  // Auto-save to localStorage on every state change
  useEffect(() => {
    localStorage.setItem('cart-state', JSON.stringify(state))
  }, [state])
  
  return (
    <CartContext.Provider value={{ state, dispatch }}>
      {children}
    </CartContext.Provider>
  )
}

// Initialize from localStorage if available
function init(initialState: CartState): CartState {
  const stored = localStorage.getItem('cart-state')
  if (!stored) return initialState
  
  try {
    return JSON.parse(stored)
  } catch (e) {
    console.warn('Failed to parse stored cart:', e)
    return initialState
  }
}

// On page reload, cart is restored automatically
// No user data loss on browser crash/refresh
```

**Benefit**: Cart survives page refresh, browser crash, network issues.

---

### 4.3 Hybrid API Response Validation

**Strategy**: Validate critical fields (amounts, IDs), trust rest.

**Implementation Pattern**:

```typescript
import { z } from 'zod'

const OrderSchema = z.object({
  id: z.string().min(1),
  total: z.number().positive(),
  items: z.array(z.object({
    menuId: z.string(),
    quantity: z.number().int().positive(),
    unitPrice: z.number().positive(),
  })),
  status: z.enum(['pending', 'confirmed', 'completed', 'cancelled']),
})

export async function getOrder(orderId: string) {
  const response = await fetch(`/api/orders/${orderId}`)
  const data = await response.json()
  
  try {
    // Validate critical structure
    const validated = OrderSchema.parse(data)
    return validated
  } catch (error) {
    console.error('Invalid order response:', error)
    throw new Error('Received invalid order from server')
  }
}
```

**Rationale**:
- Prevents data type mismatches causing crashes
- Avoids runtime validation for non-critical fields
- Balance between safety and performance

---

### 4.4 Basic Event Analytics Pattern

**Strategy**: Track key events (menu loaded, order submitted) without external service.

**Implementation Pattern**:

```typescript
// src/lib/analytics.ts
export function trackEvent(name: string, data?: Record<string, unknown>) {
  // Development: log to console
  if (process.env.NODE_ENV === 'development') {
    console.log(`[Analytics] ${name}`, data)
  }
  
  // Production: send to optional analytics service
  if (process.env.NEXT_PUBLIC_ANALYTICS_KEY) {
    // Send to GA4, Mixpanel, etc.
    gtag?.event(name, data)
  }
}

// Usage: Track critical events
export function MenuScreen() {
  useEffect(() => {
    trackEvent('menu_loaded', { storeId })
  }, [])
  
  return (
    <button onClick={() => {
      trackEvent('order_submitted', { total: cart.total })
      submitOrder()
    }}>
      Submit Order
    </button>
  )
}
```

**Benefit**: Non-intrusive monitoring; optional external service.

---

### 4.5 Accessible Component Patterns (Radix UI)

**Strategy**: Use Radix UI for built-in accessibility, customize with Tailwind.

**Implementation Pattern**:

```typescript
import * as Dialog from '@radix-ui/react-dialog'
import * as Tabs from '@radix-ui/react-tabs'

// Radix Dialog (already WCAG-compliant)
export function OrderConfirmModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  return (
    <Dialog.Root open={isOpen} onOpenChange={onClose}>
      <Dialog.Trigger asChild>
        <button>Confirm Order</button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="overlay" />
        <Dialog.Content className="modal">
          <Dialog.Title>Confirm Order?</Dialog.Title>
          <Dialog.Description>You cannot undo this action.</Dialog.Description>
          {/* Radix handles focus trap, keyboard nav, ARIA automatically */}
          <button onClick={onClose}>Cancel</button>
          <button onClick={() => submitOrder()}>Confirm</button>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

// Radix Tabs (keyboard nav included)
export function OrderTabs() {
  return (
    <Tabs.Root defaultValue="active">
      <Tabs.List aria-label="Orders">
        <Tabs.Trigger value="active">Active</Tabs.Trigger>
        <Tabs.Trigger value="history">History</Tabs.Trigger>
      </Tabs.List>
      <Tabs.Content value="active">
        {/* Active orders */}
      </Tabs.Content>
      <Tabs.Content value="history">
        {/* Order history */}
      </Tabs.Content>
    </Tabs.Root>
  )
}
```

**Benefit**: Built-in keyboard navigation, screen reader support, ARIA labels.

---

### 4.6 Core Web Vitals Tracking (Selective)

**Strategy**: Track INP (interaction latency) and LCP (page load) for performance monitoring.

**Implementation Pattern**:

```typescript
// src/lib/web-vitals.ts
import { getCLS, getFID, getLCP } from 'web-vitals'

export function trackWebVitals() {
  // Track INP (Interaction to Next Paint)
  getFID((metric) => {
    if (metric.value > 500) {
      // Slow interaction
      console.warn('Slow interaction:', metric)
    }
  })
  
  // Track LCP (Largest Contentful Paint)
  getLCP((metric) => {
    if (metric.value > 5000) {
      // Slow page load
      console.warn('Slow page load:', metric)
    }
  })
}

// Call in _app.tsx
export default function App() {
  useEffect(() => {
    trackWebVitals()
  }, [])
  
  return <Component {...pageProps} />
}
```

---

### 4.7 Keyboard Accessibility Testing Pattern

**Strategy**: Automated axe-core checks + manual testing on critical flows.

**Implementation Pattern**:

```typescript
// src/test/accessibility.test.ts
import { render } from '@testing-library/react'
import { axe, toHaveNoViolations } from 'jest-axe'

describe('Accessibility', () => {
  test('CartScreen is accessible', async () => {
    const { container } = render(<CartScreen />)
    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })
  
  test('Can navigate cart with keyboard', async () => {
    const { getByRole } = render(<CartScreen />)
    const addButton = getByRole('button', { name: /add/i })
    
    // Tab to button
    addButton.focus()
    expect(document.activeElement).toBe(addButton)
    
    // Press Enter to activate
    fireEvent.keyDown(addButton, { key: 'Enter', code: 'Enter' })
    
    expect(addButton).toHaveFocus()
  })
})
```

---

### 4.8 Dark Mode Pattern (System Preference)

**Strategy**: Detect system dark mode preference, provide manual override.

**Implementation Pattern**:

```typescript
// src/hooks/useDarkMode.ts
export function useDarkMode() {
  const [isDark, setIsDark] = useState(false)
  
  useEffect(() => {
    // Check system preference
    const prefersLight = !window.matchMedia('(prefers-color-scheme: dark)').matches
    setIsDark(!prefersLight)
    
    // Listen for changes
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    const handler = (e: MediaQueryListEvent) => setIsDark(e.matches)
    
    mediaQuery.addEventListener('change', handler)
    return () => mediaQuery.removeEventListener('change', handler)
  }, [])
  
  const toggleDarkMode = () => {
    setIsDark(!isDark)
    // Persist preference
    localStorage.setItem('theme', isDark ? 'light' : 'dark')
  }
  
  return { isDark, toggleDarkMode }
}

// Usage: Apply Tailwind dark class
export function App() {
  const { isDark } = useDarkMode()
  
  return (
    <div className={isDark ? 'dark' : 'light'}>
      {/* Content auto-responds to dark: prefix in Tailwind */}
      <div className="dark:bg-gray-900 dark:text-white">
        {/* Dark mode classes applied automatically */}
      </div>
    </div>
  )
}
```

---

## Summary Table

| Pattern | Purpose | Implementation |
|---------|---------|-----------------|
| **Hybrid Resilience** | Balance UX and safety | Optimistic for cart, pessimistic for orders |
| **SSE Reconnection** | Auto-recover connections | Exponential backoff + visible indicator |
| **Session Recovery** | Preserve cart on expiry | Recover local state, create new session |
| **Order Queuing** | Auto-retry on reconnection | Queue failed orders, retry on `online` event |
| **Strategic Memoization** | Optimize heavy components | Memoize calculations, not simple renders |
| **Lazy Image Loading** | Reduce initial load time | Intersection Observer for viewport |
| **SSE Batching** | Reduce UI flicker | Collect messages, apply in batches |
| **Layered XSS** | Multi-layer security | Escaping + CSP + sanitization |
| **Dual Session Validation** | Prevent token tampering | Local check + server validation |
| **Multi-Level Error Boundaries** | Graceful degradation | Granular boundaries per feature |
| **Auto-Persisting State** | Survive crashes/refresh | Auto-save cart to localStorage |
| **Hybrid Response Validation** | Balance safety/performance | Validate critical fields, trust rest |
| **Basic Analytics** | Monitor key events | Console logging + optional GA4 |
| **Accessible Components** | WCAG 2.1 Level AA | Use Radix UI + Tailwind |
| **Web Vitals Tracking** | Measure performance | INP + LCP selective tracking |
| **Keyboard Testing** | Ensure keyboard nav | Automated + manual testing |
| **Dark Mode** | Respect user preference | System preference + manual toggle |

---

## Approval Status

**Status**: ✅ FINALIZED

**Ready for**: Code Generation stage

