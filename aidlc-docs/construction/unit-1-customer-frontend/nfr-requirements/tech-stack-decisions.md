# Unit 1: Customer Frontend - Tech Stack Decisions

**Unit**: Customer Frontend (Next.js)  
**Date**: 2026-08-31  
**Status**: FINALIZED

---

## Executive Summary

Unit 1 tech stack is **modern, lean, and production-ready**:
- **Frontend**: Next.js 14+ (App Router) with React 18+
- **Styling**: Tailwind CSS 3+ (utility-first, responsive)
- **State Management**: Context API + useReducer + localStorage
- **API Integration**: TanStack Query (React Query) + native EventSource (SSE)
- **Type Safety**: TypeScript strict mode
- **Testing**: Vitest + React Testing Library
- **Build**: Next.js built-in (Webpack)

**Rationale**: Minimal dependencies, modern React patterns, suitable for small-to-medium scale, easy to maintain and extend.

---

## 1. Runtime & Framework

### Decision: React 18+ & Next.js 14+ (App Router)

**Choice**: ✅ Latest stable versions

**Alternatives Considered**:
| Alternative | Pros | Cons | Verdict |
|-------------|------|------|--------|
| React 17 + Pages Router | Stable, battle-tested | Older patterns, no concurrent features | ❌ Outdated |
| React 18 + Vite | Faster build, modern | Lose Next.js SSR/SSG benefits | ❌ Overkill for this scope |
| React 18 + Gatsby | Great DX, static-first | Slower builds, overkill for dynamic menus | ❌ Overcomplicated |

**Implementation**:
```json
{
  "dependencies": {
    "react": "^18.3.0",
    "react-dom": "^18.3.0",
    "next": "^14.1.0"
  }
}
```

**Next.js Configuration** (`next.config.js`):
```javascript
/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  compression: true,
  images: {
    formats: ['image/avif', 'image/webp'],
  },
  experimental: {
    // Enable optimizations for small app
  },
}

module.exports = nextConfig
```

**Rationale**:
- React 18 offers concurrent rendering, automatic batching, Suspense for SSR
- Next.js 14 with App Router provides:
  - File-based routing (cleaner than Pages Router)
  - Server Components (reduce JS bundle)
  - Layout nesting (shared UI patterns)
  - Built-in image optimization
- Perfect for table-order UX: responsive, fast renders

---

## 2. Styling Solution

### Decision: Tailwind CSS 3+ (Utility-First)

**Choice**: ✅ Tailwind CSS

**Alternatives Considered**:
| Alternative | Pros | Cons | Verdict |
|-------------|------|------|--------|
| CSS Modules | Scoped, no conflicts | Verbose, slower dev, no design tokens | ❌ Too manual |
| styled-components | Dynamic styles, DX | Runtime CSS-in-JS, larger bundle | ❌ Overkill |
| Vanilla CSS | Minimal overhead | No design tokens, inconsistency | ❌ Not scalable |
| UnocSS | Faster, lighter | Smaller ecosystem | ⚠️ Consider if performance critical |

**Implementation**:
```javascript
// tailwind.config.js
export default {
  content: ['./src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: '#3b82f6',
        success: '#10b981',
        warning: '#f59e0b',
        error: '#ef4444',
      },
      spacing: {
        // Restaurant UX: comfortable touch targets
        'touch-sm': '44px',
        'touch-md': '48px',
        'touch-lg': '56px',
      },
    },
  },
  plugins: [
    require('@tailwindcss/forms'),
    require('@tailwindcss/typography'),
  ],
}
```

**Benefits**:
- Fast development (no CSS context switching)
- Consistent design tokens
- Built-in responsive design (mobile-first)
- Smaller final bundle than alternatives
- Excellent dark mode support via `dark:` prefix

**Dark Mode** (optional):
```javascript
{
  darkMode: 'class', // Toggle via document.documentElement.classList
}
```

**Rationale**: Perfect for rapid prototyping and long-term maintainability. Tailwind is industry standard, excellent community support.

---

## 3. State Management

### Decision: Context API + useReducer + localStorage

**Choice**: ✅ Context API (no Redux/Zustand/Jotai)

**Architecture**:
```typescript
// src/context/CartContext.tsx
interface CartState {
  items: CartItem[]
  sessionId: string
  lastUpdated: number
}

interface CartContextType {
  state: CartState
  dispatch: React.Dispatch<CartAction>
}

export const CartContext = React.createContext<CartContextType>(null!)

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(cartReducer, initialState, initializeFromStorage)
  
  // Auto-sync to localStorage on state change
  useEffect(() => {
    localStorage.setItem('cart-state', JSON.stringify(state))
  }, [state])
  
  return (
    <CartContext.Provider value={{ state, dispatch }}>
      {children}
    </CartContext.Provider>
  )
}

export const useCart = () => {
  const context = useContext(CartContext)
  if (!context) throw new Error('useCart must be used within CartProvider')
  return context
}
```

**Alternatives Considered**:
| Alternative | Pros | Cons | Verdict |
|-------------|------|------|--------|
| Redux Toolkit | Powerful, predictable | Boilerplate-heavy, overkill | ❌ Over-engineered |
| Zustand | Lightweight, DX | Less mature, smaller community | ⚠️ Could reconsider if scale grows |
| Jotai | Atom-based, granular | Learning curve, smaller ecosystem | ⚠️ Interesting but not for MVP |
| MobX | Reactive, auto-tracking | Implicit behavior, harder to debug | ❌ Too magic |

**Rationale**:
- Current cart complexity: add, remove, update quantity, clear — simple state machine
- localStorage integration straightforward
- No external dependencies (Context + useReducer are built-in)
- If state grows → easily migrate to Redux/Zustand later without architectural changes

---

## 4. API Client Integration

### Decision: TanStack Query (React Query) + Fetch API

**Choice**: ✅ TanStack Query v4+

**Setup**:
```typescript
// src/lib/api.ts
import { QueryClient } from '@tanstack/react-query'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,        // 5 min
      gcTime: 10 * 60 * 1000,          // 10 min (formerly cacheTime)
      retry: 3,
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
    },
    mutations: {
      retry: 1,
    },
  },
})

// Example: Fetch menus
export function useMenus(storeId: string) {
  return useQuery({
    queryKey: ['menus', storeId],
    queryFn: () => fetch(`/api/menus?storeId=${storeId}`).then(r => r.json()),
  })
}

// Example: Create order
export function useCreateOrder() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (orderData: OrderPayload) =>
      fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(orderData),
      }).then(r => r.json()),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] })
    },
  })
}
```

**Alternatives Considered**:
| Alternative | Pros | Cons | Verdict |
|-------------|------|------|--------|
| Fetch API (raw) | Native, no deps | Manual caching, retry, error handling | ⚠️ Too verbose |
| Axios | Popular, DX | Extra dependency, no caching built-in | ⚠️ Redundant with TQ |
| SWR | Lightweight, caching | Less powerful than TanStack Query | ❌ Less suitable |

**Benefits**:
- Automatic request deduplication (same query in parallel → single request)
- Built-in caching and stale-while-revalidate pattern
- Automatic retry with exponential backoff
- Perfect for SSE + REST integration:
  - REST for initial data: `/api/menus`
  - SSE for updates: `EventSource('/api/stream/updates')`
  - TanStack Query invalidates cache on SSE events

**Rationale**: Essential for synchronizing real-time SSE updates with REST caching.

---

## 5. Real-Time Communication (SSE)

### Decision: Native Browser EventSource API

**Choice**: ✅ Native EventSource (no external libraries)

**Custom Hook**:
```typescript
// src/hooks/useSSE.ts
export function useSSE(url: string | null, onMessage: (data: unknown) => void) {
  useEffect(() => {
    if (!url) return
    
    let eventSource: EventSource | null = null
    let reconnectTimeout: NodeJS.Timeout | null = null
    let retryCount = 0
    const MAX_RETRIES = 8  // 1 + 2 + 4 + 8 + 16 + 32 + 64 + max 30s
    
    function connect() {
      try {
        eventSource = new EventSource(url)
        
        eventSource.addEventListener('update', (event) => {
          try {
            const data = JSON.parse(event.data)
            onMessage(data)
            retryCount = 0  // Reset on success
          } catch (error) {
            console.error('Failed to parse SSE message:', error)
          }
        })
        
        eventSource.addEventListener('error', () => {
          eventSource?.close()
          
          // Exponential backoff reconnect
          const delay = Math.min(1000 * Math.pow(2, retryCount), 30000)
          retryCount++
          
          if (retryCount <= MAX_RETRIES) {
            reconnectTimeout = setTimeout(connect, delay)
          }
        })
      } catch (error) {
        console.error('Failed to create EventSource:', error)
      }
    }
    
    connect()
    
    return () => {
      eventSource?.close()
      if (reconnectTimeout) clearTimeout(reconnectTimeout)
    }
  }, [url, onMessage])
}

// Usage in component:
const { data: orderStatus } = useQuery(...)
useSSE(`/api/stream/orders?sessionId=${sessionId}`, (data) => {
  if (data.type === 'order-status') {
    queryClient.setQueryData(['order', data.orderId], data.status)
  }
})
```

**Alternatives Considered**:
| Alternative | Pros | Cons | Verdict |
|-------------|------|------|--------|
| eventsource npm | Polyfill support | Extra dep, modern browsers have native | ❌ Unnecessary |
| Socket.io | Real-time bidirectional | Heavy, overkill for SSE-only | ❌ Over-engineered |
| WebSockets | True bidirectional | More complex, not needed for one-way updates | ❌ Overkill |
| RxJS observables | Functional, composable | Learning curve, extra dep | ⚠️ Consider if patterns grow |

**Benefits**:
- Native browser API (zero dependencies)
- Perfect for one-way server-to-client updates
- Built-in automatic reconnection attempts
- Works with all modern browsers
- Simple, predictable event model

**Rationale**: EventSource is ideal for our use case (menu updates, order status). No need for bidirectional communication. Zero dependencies.

---

## 6. Type Safety

### Decision: TypeScript Strict Mode

**Configuration** (`tsconfig.json`):
```json
{
  "compilerOptions": {
    "target": "ES2020",
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "jsx": "react-jsx",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "moduleResolution": "node",
    "baseUrl": "./src",
    "paths": {
      "@/*": ["./*"]
    }
  }
}
```

**Type Definitions** (`src/types/domain.ts`):
```typescript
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

export interface CartItem {
  menuId: string
  name: string
  quantity: number
  unitPrice: number
  subtotal: number  // calculated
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
}

// Use in components:
const Menu: React.FC<{ items: MenuItem[] }> = ({ items }) => {
  return items.map(item => <MenuItem key={item.id} item={item} />)
}
```

**Rationale**: Catch errors at compile time, improve IDE autocomplete, self-documenting code.

---

## 7. Testing Stack

### Decision: Vitest + React Testing Library

**Configuration**:
```typescript
// vitest.config.ts
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html', 'lcov'],
      exclude: ['node_modules/', 'src/test/'],
      lines: 60,      // 60% minimum coverage
      functions: 60,
      branches: 50,
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
})
```

**Test Setup** (`src/test/setup.ts`):
```typescript
import '@testing-library/jest-dom'
import { queryClient } from '@/lib/api'
import { server } from './mocks/server'

beforeAll(() => server.listen())
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

afterEach(() => {
  queryClient.clear()
})
```

**Example Tests**:
```typescript
// src/components/Cart.test.tsx
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Cart } from './Cart'
import { CartProvider } from '@/context/CartContext'

describe('Cart Component', () => {
  it('adds item to cart', async () => {
    render(
      <CartProvider>
        <Cart />
      </CartProvider>
    )
    
    const addButton = screen.getByRole('button', { name: /add to cart/i })
    await userEvent.click(addButton)
    
    expect(screen.getByText(/1 item/i)).toBeInTheDocument()
  })
})
```

**Alternatives Considered**:
| Alternative | Pros | Cons | Verdict |
|-------------|------|------|--------|
| Jest | Industry standard | Slower, heavier config | ⚠️ Vitest is faster |
| Playwright E2E | Great for UX testing | Separate tool, slower | ⚠️ Optional later |
| Cypress | Great DX | Slower, heavier | ⚠️ Overkill for unit/integration |

**Rationale**:
- Vitest: Fast, ESM-first, minimal config, better DX than Jest
- React Testing Library: Tests user behavior, not implementation
- Coverage target 60%: Pragmatic for MVP (not over-tested)

---

## 8. Build and Deployment

### Decision: Next.js Built-In (Webpack)

**Build Command**:
```bash
npm run build   # Production build
npm run dev     # Development with hot reload
npm run lint    # ESLint + Prettier
npm run test    # Vitest
```

**package.json Scripts**:
```json
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "eslint . --max-warnings 0 && prettier --check .",
    "format": "prettier --write .",
    "test": "vitest",
    "test:ui": "vitest --ui",
    "test:coverage": "vitest --coverage"
  }
}
```

**Optimization**:
```javascript
// next.config.js - Optimizations
const nextConfig = {
  compress: true,
  swcMinify: true,  // SWC minifier (faster)
  images: {
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [640, 750, 828, 1080, 1200],
  },
  experimental: {
    optimizePackageImports: ['@'],
  },
}
```

**Production Bundle Size Target**:
- JavaScript: <100KB (gzipped)
- CSS: <20KB (gzipped)
- Images: Lazy-loaded, optimized

---

## 9. Dependency Summary

### Production Dependencies

```json
{
  "dependencies": {
    "react": "^18.3.0",
    "react-dom": "^18.3.0",
    "next": "^14.1.0",
    "@tanstack/react-query": "^5.0.0",
    "clsx": "^2.0.0",
    "next-auth": "^5.0.0"
  }
}
```

**Rationale**:
- `react`, `react-dom`, `next`: Core framework
- `@tanstack/react-query`: HTTP client + caching
- `clsx`: Conditional className merging (tiny, useful with Tailwind)
- `next-auth`: Session management (optional, can use backend-only)

### Development Dependencies

```json
{
  "devDependencies": {
    "@types/node": "^20.0.0",
    "@types/react": "^18.2.0",
    "@types/react-dom": "^18.2.0",
    "typescript": "^5.3.0",
    "tailwindcss": "^3.4.0",
    "@tailwindcss/forms": "^0.5.7",
    "autoprefixer": "^10.4.17",
    "postcss": "^8.4.33",
    "eslint": "^8.55.0",
    "@typescript-eslint/eslint-plugin": "^6.13.0",
    "prettier": "^3.1.0",
    "vitest": "^1.1.0",
    "@testing-library/react": "^14.1.0",
    "@testing-library/jest-dom": "^6.1.5",
    "@vitest/ui": "^1.1.0",
    "@vitest/coverage-v8": "^1.1.0"
  }
}
```

---

## 10. Performance Targets

### Metrics

| Metric | Target | Tool |
|--------|--------|------|
| Lighthouse Performance | 80+ | lighthouse-ci |
| Bundle Size | <100KB JS (gzipped) | bundlesize.io |
| First Contentful Paint | <2s | Lighthouse |
| Interaction to Next Paint | <100ms | web-vitals |

### Monitoring

```typescript
// src/lib/analytics.ts - Web Vitals
import { getCLS, getFID, getFCP, getLCP, getTTFB } from 'web-vitals'

export function reportWebVitals() {
  getCLS(console.log)
  getFID(console.log)
  getFCP(console.log)
  getLCP(console.log)
  getTTFB(console.log)
}
```

---

## 11. Security and Compliance

### Content Security Policy (CSP)

```typescript
// next.config.js
const securityHeaders = [
  {
    key: 'Content-Security-Policy',
    value: "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self'; connect-src 'self' https://api.example.com;"
  },
  {
    key: 'X-Content-Type-Options',
    value: 'nosniff'
  },
  {
    key: 'X-Frame-Options',
    value: 'DENY'
  },
]

module.exports = {
  async headers() {
    return [
      {
        source: '/:path*',
        headers: securityHeaders,
      },
    ]
  },
}
```

---

## 12. Next Steps & Adoption

### Phase 1: Scaffold Project
```bash
npx create-next-app@latest --typescript --tailwind

# Add packages
npm install @tanstack/react-query

# Add dev packages
npm install -D @testing-library/react vitest jsdom
```

### Phase 2: Core Setup
- [ ] TypeScript config (strict mode)
- [ ] Tailwind setup + custom theme
- [ ] Context API + useReducer pattern
- [ ] TanStack Query setup
- [ ] Testing infrastructure

### Phase 3: Component Development
- [ ] Layout and routing structure
- [ ] Menu, Cart, History screens
- [ ] Real-time SSE integration
- [ ] localStorage sync

---

## Final Checklist

✅ React 18+ with Next.js 14+ (App Router)  
✅ Tailwind CSS for styling  
✅ Context API for state management  
✅ TanStack Query for API/caching  
✅ EventSource for SSE real-time  
✅ TypeScript strict mode  
✅ Vitest + React Testing Library  
✅ Minimal dependencies (<20 production packages)  
✅ Production-ready performance targets  
✅ Security headers and CSP  

---

## Approval Status

**Status**: ✅ FINALIZED

**Ready for**: NFR Design stage (patterns and architecture details)

