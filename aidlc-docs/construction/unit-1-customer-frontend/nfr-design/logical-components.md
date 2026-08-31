# Unit 1: Customer Frontend - Logical Components & Infrastructure

**Unit**: Customer Frontend (Next.js)  
**Date**: 2026-08-31  
**Status**: FINALIZED

---

## Executive Summary

This document maps NFR design patterns to **logical components** (custom hooks, services, providers, utilities) that will be implemented in Unit 1. These components encapsulate resilience, performance, security, and accessibility patterns.

---

## 1. Core Infrastructure Components

### 1.1 Resilience Infrastructure

#### `useNetworkStatus` Hook
**Purpose**: Track and expose network connectivity status.

**Behavior**:
- Listens to `online`/`offline` events
- Exposes `isOnline` boolean
- Triggers callbacks on state changes

**API**:
```typescript
export function useNetworkStatus() {
  const [isOnline, setOnline] = useState(navigator.onLine)
  
  useEffect(() => {
    const handlers = {
      online: () => setOnline(true),
      offline: () => setOnline(false),
    }
    
    window.addEventListener('online', handlers.online)
    window.addEventListener('offline', handlers.offline)
    
    return () => {
      window.removeEventListener('online', handlers.online)
      window.removeEventListener('offline', handlers.offline)
    }
  }, [])
  
  return { isOnline }
}
```

**Used By**: Order submission, API retry logic

---

#### `useSSE` Hook
**Purpose**: Manage SSE connection with auto-reconnection.

**Behavior**:
- Creates EventSource connection
- Exponential backoff reconnection (1s, 2s, 4s, ..., max 30s)
- Emits `connected` status
- Auto-cleanup on unmount

**API**:
```typescript
export function useSSE(
  url: string | null,
  onMessage: (data: unknown) => void
): {
  connected: boolean
  retryCount: number
  manualReconnect: () => void
}
```

**Lifecycle**:
1. Component mounts → Create EventSource
2. Message received → Call `onMessage`
3. Error occurs → Close connection, schedule reconnect
4. Reconnect timeout → Retry with exponential backoff
5. Component unmounts → Close connection, clear timeout

**Used By**: Order tracking, menu updates, real-time notifications

---

#### `useLocalStorage` Hook
**Purpose**: Persist state to localStorage with auto-sync.

**Behavior**:
- Reads initial value from localStorage or default
- Auto-saves on every state change
- Handles parse errors gracefully
- Returns same API as `useState`

**API**:
```typescript
export function useLocalStorage<T>(
  key: string,
  initialValue: T
): [T, (value: T | ((val: T) => T)) => void]
```

**Used By**: Cart state, session management, user preferences

---

#### `useOrderRetry` Hook
**Purpose**: Queue and auto-retry failed orders.

**Behavior**:
- Queues failed orders to localStorage
- Listens to `online` event
- Auto-retries queued orders on reconnection
- Exposes queue status

**API**:
```typescript
export function useOrderRetry() {
  const { submitOrder } = useCreateOrder()
  const { isOnline } = useNetworkStatus()
  const [queue, setQueue] = useLocalStorage<Order[]>('orderQueue', [])
  
  const submit = async (order: Order) => {
    try {
      return await submitOrder(order)
    } catch (error) {
      // Queue for later
      setQueue(prev => [...prev, order])
      return null
    }
  }
  
  // Auto-retry on reconnection
  useEffect(() => {
    if (!isOnline || queue.length === 0) return
    
    queue.forEach(order => submit(order))
  }, [isOnline, queue])
  
  return { submit, queue }
}
```

**Used By**: Order creation screen

---

### 1.2 Performance Infrastructure

#### `useDebounce` Hook
**Purpose**: Debounce frequent state updates.

**Behavior**:
- Delays function execution
- Cancels previous timeout on new call
- Returns debounced value after delay

**API**:
```typescript
export function useDebounce<T>(value: T, delay: number): T
```

**Used By**: Menu search, filter operations

---

#### `useMemoCompare` Hook
**Purpose**: Memoize value only when content changes (not reference).

**Behavior**:
- Compares previous and current values with custom equality
- Useful for objects that may have same content but different reference

**API**:
```typescript
export function useMemoCompare<T>(
  next: T,
  compare: (prev: T, next: T) => boolean
): T
```

**Used By**: Cart item comparisons

---

#### `useLazyImage` Hook
**Purpose**: Lazy-load images via Intersection Observer.

**Behavior**:
- Tracks visibility via IntersectionObserver
- Returns `isVisible` and `ref`
- Cleans up observer on unmount

**API**:
```typescript
export function useLazyImage(
  options?: IntersectionObserverInit
): {
  ref: React.RefObject<HTMLDivElement>
  isVisible: boolean
}
```

**Used By**: Menu item images, promotional images

---

#### `useQueryCache` Hook
**Purpose**: Configure TanStack Query cache invalidation patterns.

**Behavior**:
- Provides query invalidation helpers
- Integrates with SSE message handlers
- Auto-invalidates stale queries

**API**:
```typescript
export function useQueryCache() {
  const queryClient = useQueryClient()
  
  return {
    invalidateMenus: () => queryClient.invalidateQueries({ queryKey: ['menus'] }),
    invalidateOrders: () => queryClient.invalidateQueries({ queryKey: ['orders'] }),
    invalidateAll: () => queryClient.invalidateQueries(),
  }
}
```

**Used By**: SSE message handlers, after mutations

---

### 1.3 Security Infrastructure

#### `useSessionValidation` Hook
**Purpose**: Validate session and handle expiry.

**Behavior**:
- Checks localStorage expiry timestamp
- Validates with server on app init
- Clears session on 401 errors
- Triggers recovery if needed

**API**:
```typescript
export function useSessionValidation() {
  const [isValid, setValid] = useState(false)
  const [sessionId, setSessionId] = useState<string | null>(null)
  
  useEffect(() => {
    validateSession()
  }, [])
  
  const validateSession = async () => {
    const id = localStorage.getItem('sessionId')
    const expiry = parseInt(localStorage.getItem('sessionExpiry') || '0')
    
    if (!id || expiry <= Date.now()) {
      setValid(false)
      return
    }
    
    // Server-side validation
    try {
      const response = await fetch('/api/session/validate', {
        method: 'POST',
        body: JSON.stringify({ sessionId: id }),
      })
      setValid(response.ok)
      setSessionId(id)
    } catch (error) {
      setValid(false)
    }
  }
  
  return { isValid, sessionId, revalidate: validateSession }
}
```

**Used By**: App initialization, API middleware

---

#### `useSanitizedContent` Hook
**Purpose**: Safely render dynamic content with XSS prevention.

**Behavior**:
- Sanitizes content if necessary
- Escapes by default (React)
- Logs suspicious content

**API**:
```typescript
export function useSanitizedContent(content: string): string {
  return useMemo(() => {
    // React auto-escapes in JSX, but sanitize if using dangerouslySetInnerHTML
    if (content.includes('<') || content.includes('&')) {
      return DOMPurify.sanitize(content)
    }
    return content
  }, [content])
}
```

**Used By**: Menu item descriptions, order notes

---

### 1.4 Accessibility Infrastructure

#### `useAccessibility` Hook
**Purpose**: Track and enhance accessibility features.

**Behavior**:
- Detects keyboard navigation
- Provides focus management helpers
- Logs a11y issues in development

**API**:
```typescript
export function useAccessibility() {
  const [isKeyboardUser, setKeyboardUser] = useState(false)
  
  useEffect(() => {
    const handleKeydown = () => setKeyboardUser(true)
    const handleMousedown = () => setKeyboardUser(false)
    
    window.addEventListener('keydown', handleKeydown)
    window.addEventListener('mousedown', handleMousedown)
    
    return () => {
      window.removeEventListener('keydown', handleKeydown)
      window.removeEventListener('mousedown', handleMousedown)
    }
  }, [])
  
  return { isKeyboardUser }
}
```

**Used By**: All interactive components for focus styling

---

## 2. State Management Components

### 2.1 `CartContext` Provider
**Purpose**: Centralized cart state with persistence.

**State Structure**:
```typescript
interface CartState {
  items: CartItem[]
  lastUpdated: number
  sessionId: string
}

interface CartAction {
  type: 'ADD' | 'REMOVE' | 'UPDATE_QUANTITY' | 'CLEAR'
  payload?: any
}
```

**Behavior**:
- Manages cart items list
- Auto-saves to localStorage
- Supports undo/recovery
- Validates item quantities

**Reducer Logic**:
- `ADD`: Insert item or increment quantity
- `REMOVE`: Delete item from cart
- `UPDATE_QUANTITY`: Change item quantity
- `CLEAR`: Empty cart entirely

**Auto-Persistence**:
```typescript
useEffect(() => {
  localStorage.setItem('cart-state', JSON.stringify(state))
}, [state])
```

**Recovery on Init**:
- Read from localStorage
- Validate items still exist on server
- Show recovery notification if restored

**Used By**: All components that read/write cart

---

### 2.2 `SessionContext` Provider
**Purpose**: Centralized session management.

**State Structure**:
```typescript
interface SessionState {
  sessionId: string | null
  storeId: string | null
  tableId: string | null
  expiresAt: number
  isValid: boolean
}
```

**Behavior**:
- Stores session metadata
- Manages session lifecycle
- Triggers recovery on expiry
- Validates session authenticity

**Session Lifecycle**:
1. User visits table URL → Server creates session
2. SessionId stored in localStorage + context
3. Context provider initializes from localStorage
4. Every 5 min: Check expiry locally
5. On API error 401: Clear session, redirect to init
6. On expiry: Attempt recovery or new session

**Used By**: API calls, auth checks, server init

---

### 2.3 `NotificationContext` Provider
**Purpose**: Global toast/notification system.

**State Structure**:
```typescript
interface Notification {
  id: string
  message: string
  type: 'info' | 'success' | 'error' | 'warning'
  duration?: number
}
```

**Behavior**:
- Queue notifications
- Auto-dismiss after duration
- Allow manual dismissal
- Support stacking

**Used By**: Error handling, success messages, feedback

---

## 3. API & Data Fetching Components

### 3.1 `useMenus` Hook
**Purpose**: Fetch and cache menu data.

**Behavior**:
- Fetches menus on first call
- Caches for 10 minutes
- Provides isLoading, error states
- Integrates with SSE for real-time updates

**API**:
```typescript
export function useMenus(storeId: string) {
  return useQuery({
    queryKey: ['menus', storeId],
    queryFn: () => fetch(`/api/menus?storeId=${storeId}`).then(r => r.json()),
    staleTime: 10 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
  })
}
```

**SSE Integration**:
- Listen to SSE `menu-updated` event
- Call `queryClient.invalidateQueries({ queryKey: ['menus'] })`
- Auto-refetch latest menu

**Used By**: Menu screen

---

### 3.2 `useCreateOrder` Hook
**Purpose**: Submit order with optimistic updates and error handling.

**Behavior**:
- Pessimistic submission (wait for confirmation)
- Show loading spinner during submission
- Handle 400/500/timeout errors
- Auto-retry on network recovery

**API**:
```typescript
export function useCreateOrder() {
  const [cart, setCart] = useContext(CartContext)
  const { sessionId } = useContext(SessionContext)
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: (orderData: Order) =>
      fetch('/api/orders', {
        method: 'POST',
        headers: { 'X-Session-ID': sessionId },
        body: JSON.stringify(orderData),
      }).then(r => {
        if (!r.ok) throw new Error(`Order failed: ${r.status}`)
        return r.json()
      }),
    onSuccess: (result) => {
      // Clear cart on success
      setCart({ items: [], sessionId })
      // Invalidate order queries
      queryClient.invalidateQueries({ queryKey: ['orders'] })
    },
    onError: (error) => {
      // Show error toast
      toast.error(`Failed to place order: ${error.message}`)
    },
  })
}
```

**Used By**: Order confirmation screen

---

### 3.3 `useOrders` Hook
**Purpose**: Fetch and track order history.

**Behavior**:
- Fetches user's orders
- Subscribes to SSE order updates
- Auto-refetches on status changes
- Caches with 5-minute stale time

**API**:
```typescript
export function useOrders(sessionId: string) {
  const queryClient = useQueryClient()
  const { connected } = useSSE(
    `/api/stream/orders?sessionId=${sessionId}`,
    (update) => {
      if (update.type === 'order-status') {
        queryClient.setQueryData(['orders', sessionId], (old: Order[]) =>
          old.map(o => o.id === update.orderId ? { ...o, status: update.status } : o)
        )
      }
    }
  )
  
  return useQuery({
    queryKey: ['orders', sessionId],
    queryFn: () => fetch(`/api/orders?sessionId=${sessionId}`).then(r => r.json()),
  })
}
```

**Used By**: Order history screen, real-time tracking

---

## 4. Error Handling Components

### 4.1 `ErrorBoundary` Wrapper Component
**Purpose**: Catch React rendering errors gracefully.

**Behavior**:
- Wraps components
- Catches children's errors
- Shows fallback UI
- Logs errors for debugging

**Placement**:
- Top-level: Catch catastrophic errors
- Per-screen: Menu, Cart, History, Order screens
- Per-feature: Complex sub-components

**Error Types Caught**:
- Render errors (null/undefined in JSX)
- Event handler errors (during lifecycle)
- State update errors

**Not Caught**:
- Async errors (use try-catch in hooks)
- Event listener errors
- Timer/callback errors

---

### 4.2 `useErrorHandler` Hook
**Purpose**: Centralized error handling logic.

**Behavior**:
- Catches promise rejections
- Normalizes error formats
- Routes to appropriate handlers
- Logs for debugging

**API**:
```typescript
export function useErrorHandler() {
  const notify = useNotification()
  
  return {
    handleNetworkError: (error) => {
      notify('Network error. Retrying...', 'error')
    },
    handleAuthError: (error) => {
      notify('Session expired. Redirecting...', 'warning')
      // Redirect to session init
    },
    handleValidationError: (error) => {
      notify(`Invalid input: ${error.message}`, 'error')
    },
    handleServerError: (error) => {
      notify('Server error. Please try again.', 'error')
      logErrorToService(error)
    },
  }
}
```

**Used By**: API call wrappers, form submissions

---

## 5. Monitoring & Analytics Components

### 5.1 `useWebVitals` Hook
**Purpose**: Track Core Web Vitals.

**Tracks**:
- INP (Interaction to Next Paint) — responsiveness
- LCP (Largest Contentful Paint) — load performance
- (CLS excluded for MVP — use Lighthouse for debugging)

**Behavior**:
- Initializes on app load
- Logs to console in development
- Sends to optional analytics in production
- Warns if metrics exceed thresholds

**API**:
```typescript
export function useWebVitals() {
  useEffect(() => {
    getCLS(metric => {
      if (metric.value > 0.1) console.warn('High CLS:', metric.value)
    })
    getFID(metric => {
      if (metric.value > 500) console.warn('Slow INP:', metric.value)
    })
    getLCP(metric => {
      if (metric.value > 5000) console.warn('Slow LCP:', metric.value)
    })
  }, [])
}
```

**Used By**: App root component

---

### 5.2 `useAnalytics` Hook
**Purpose**: Track key business events.

**Events Tracked**:
- `menu_loaded`: Menu screen viewed
- `item_added`: Item added to cart
- `order_submitted`: Order created
- `order_error`: Order submission failed
- `session_created`: New session initialized
- `session_expired`: Session validity expired

**API**:
```typescript
export function useAnalytics() {
  return {
    trackMenuLoaded: (storeId: string) =>
      trackEvent('menu_loaded', { storeId }),
    trackOrderSubmitted: (total: number, itemCount: number) =>
      trackEvent('order_submitted', { total, itemCount }),
    // ... other events
  }
}
```

**Used By**: Various screens on key actions

---

## 6. Layout & UI Components

### 6.1 `Layout` Component
**Purpose**: App-level layout with header, footer, connectivity status.

**Children**:
- `Header`: Branding, connectivity status
- `Main`: Page content (Router outlet)
- `Footer`: Links, version info
- `Toast Container`: Global notifications
- `Modal Container`: Global modals

**Responsibilities**:
- Render structural elements
- Show connectivity indicator
- Display notifications
- Handle route changes

---

### 6.2 `ErrorFallback` Component
**Purpose**: Graceful error UI.

**Displays**:
- Error message (user-friendly)
- Retry button
- Contact support link

**Types**:
- Render error (error boundary)
- Network error (API failure)
- 404 (page not found)
- 500 (server error)

---

## 7. Provider Hierarchy

```
<QueryClientProvider>
  <SessionProvider>
    <CartProvider>
      <NotificationProvider>
        <ErrorBoundary>
          <Layout>
            <Router>
              <ErrorBoundary><MenuScreen /></ErrorBoundary>
              <ErrorBoundary><CartScreen /></ErrorBoundary>
              <ErrorBoundary><OrderScreen /></ErrorBoundary>
            </Router>
          </Layout>
        </ErrorBoundary>
      </NotificationProvider>
    </CartProvider>
  </SessionProvider>
</QueryClientProvider>
```

**Order**:
1. **QueryClientProvider**: Top (data fetching foundation)
2. **SessionProvider**: Session state
3. **CartProvider**: Cart state
4. **NotificationProvider**: Global notifications
5. **ErrorBoundary**: Error catching
6. **Layout**: Structural elements
7. **Router**: Route management
8. **Screen-level ErrorBoundaries**: Granular error handling

---

## 8. Summary Table

| Component Type | Name | Purpose | Pattern |
|---|---|---|---|
| **Hook** | `useSSE` | Real-time connection | Exponential backoff reconnection |
| **Hook** | `useNetworkStatus` | Network state | Online/offline detection |
| **Hook** | `useLocalStorage` | Persistence | Auto-sync to localStorage |
| **Hook** | `useOrderRetry` | Resilience | Queue + retry on reconnection |
| **Hook** | `useSessionValidation` | Security | Dual validation (local + server) |
| **Hook** | `useMenus` | Data fetching | Query + cache + SSE integration |
| **Hook** | `useCreateOrder` | Order submission | Pessimistic with error handling |
| **Hook** | `useOrders` | Order tracking | Real-time via SSE + polling |
| **Hook** | `useDebounce` | Performance | Debounce frequent updates |
| **Hook** | `useLazyImage` | Performance | Intersection Observer |
| **Hook** | `useErrorHandler` | Error handling | Centralized error routing |
| **Hook** | `useWebVitals` | Monitoring | Track INP + LCP |
| **Hook** | `useAnalytics` | Analytics | Track business events |
| **Context** | `CartContext` | State | Cart persistence |
| **Context** | `SessionContext` | State | Session management |
| **Context** | `NotificationContext` | State | Global notifications |
| **Component** | `ErrorBoundary` | Error handling | Graceful degradation |
| **Component** | `Layout` | Structure | App shell |
| **Component** | `ErrorFallback` | UI | Error display |

---

## Approval Status

**Status**: ✅ FINALIZED

**Ready for**: Code Generation stage

