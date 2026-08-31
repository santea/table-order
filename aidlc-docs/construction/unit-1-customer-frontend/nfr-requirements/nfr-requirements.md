# Unit 1: Customer Frontend - NFR Requirements

**Unit**: Customer Frontend (Next.js)  
**Phase**: CONSTRUCTION  
**Stage**: NFR Requirements  
**Date**: 2026-08-31  
**Status**: COMPLETE

---

## Executive Summary

Based on the functional design and comprehensive NFR assessment, Unit 1 (Customer Frontend) targets a **lean, client-first architecture** optimized for small-to-medium scale deployments with emphasis on **real-time responsiveness** and **user experience resilience**.

**Key Design Principles**:
- Small-scale, table-centric load (1–10 customers/table)
- Client-driven state management with localStorage persistence
- Real-time SSE integration with aggressive auto-reconnection
- Security-conscious with backend-validated trust model
- Mobile-first responsive design with WCAG 2.1 Level AA accessibility
- Standard test coverage (60%+) with structured component organization

---

## 1. Scalability Requirements

### Load Profile
- **Concurrent Users**: Small scale (1–10 customers per table/store, <50 concurrent at peak)
- **Cart Complexity**: Small carts typical (3–10 items, single order per session)
- **Session Management**: Session-based, no per-customer auth complexity

**Rationale**: Table-order context implies focused, time-bounded usage. Each customer session is independent and temporary. Horizontal scaling (multiple stores) handled at infrastructure layer, not frontend complexity.

### Scaling Strategy
- **Client-Side Caching**: localStorage for cart and session state (no server polling)
- **Stateless Frontend**: No server-side session storage needed for Unit 1
- **Lazy Loading**: Menu data fetched on-demand, auto-refreshed via SSE
- **No Database Scaling**: Frontend does not connect to database directly

---

## 2. Performance Requirements

### Target Metrics
| Metric | Target | Rationale |
|--------|--------|-----------|
| UI Responsiveness (menu clicks, cart updates) | 200–500ms | Standard web app feel, responsive enough for restaurant UX |
| SSE Real-Time Latency | <1 second | Critical for live menu updates and order status visibility |
| Page Load Time (first meaningful paint) | 2–5 seconds | Acceptable for table-based browser access |
| Cart State Sync to localStorage | Immediate (<100ms) | User expects instant visual feedback |

### Performance Optimization Strategies
1. **Code Splitting**: Lazy-load screens (menu, cart, history) via React Router
2. **Memoization**: useMemo/useCallback for cart calculations and filters
3. **Image Optimization**: Compress menu item images, use next/image component
4. **Bundle Size**: Keep vendor dependencies minimal, tree-shake unused code
5. **localStorage Sync**: Debounce if needed, but prioritize immediate reflection for UX

---

## 3. Availability and Reliability Requirements

### Session Resilience
**Objective**: Minimize user friction when network issues occur.

- **localStorage Auto-Save**: Cart and sessionId auto-saved on every change
- **Auto-Retry on Reconnection**: Failed API calls retried automatically (backend will validate state)
- **No Data Loss**: Temporary network hiccups do not lose cart or session

**Implementation Pattern**:
```
User makes cart change
  ↓
Update Context API state
  ↓
Auto-sync to localStorage
  ↓
Send API call (fire-and-forget if needed)
  ↓
If fails → notify user, cache for retry
  ↓
On reconnection → retry queued calls
```

### SSE Reconnection Strategy
**Objective**: Maintain real-time connectivity with minimal user intervention.

- **Auto-Reconnect**: Exponential backoff (1s, 2s, 4s, 8s, max 30s)
- **Silent Reconnection**: No modal dialogs, background retry
- **Visual Indicator**: Subtle status badge if disconnected for >5 seconds
- **Manual Override**: User can force reconnect via UI button if needed

**Rationale**: Aggressive reconnection keeps customers informed of live updates without friction.

### Uptime Expectations
- **Target**: Best effort (no strict SLA required)
- **Graceful Degradation**: Frontend continues functioning without SSE (orders still placeable)
- **Server Availability**: Backend/database issues do not cascade to frontend

---

## 4. Security Requirements

### Input Validation and XSS Prevention
**Approach**: Context-appropriate validation with backend trust.

- **User-Generated Content**: Menu names, descriptions (admin-supplied) — sanitize before render
- **Dynamic Content**: Order status messages, user-entered notes — HTML escape before display
- **Safe Rendering**: Use React's default JSX escaping (no dangerouslySetInnerHTML)

**Implementation**:
```typescript
// Safe: React auto-escapes
<div>{menuItem.description}</div>

// Unsafe: Avoid
<div dangerouslySetInnerHTML={{__html: menuItem.description}} />
```

### Session Security
- **Frontend Validation**: Detect session expiry locally (check localStorage timestamp)
- **Backend-Driven**: Server validates sessionId on every API call (Source of truth)
- **No Token Refresh**: SessionId is opaque to frontend; server manages lifecycle

**Auth Flow**:
```
Browser accesses table URL
  ↓
Server generates sessionId (httpOnly cookie or URL param)
  ↓
Frontend caches sessionId in localStorage
  ↓
Every API call includes sessionId
  ↓
Server validates; invalid → 401, frontend clears session
```

### localStorage Security
- **No Sensitive Data**: sessionId and cart items (by ID only) stored
- **No Payment Info**: Prices, totals calculated client-side; not persisted
- **No Personal Details**: No customer names, contact info, or addresses
- **Ephemeral**: Data auto-cleared on logout or 16h expiry

---

## 5. Tech Stack Decisions

### Frontend Framework
| Component | Choice | Version | Rationale |
|-----------|--------|---------|-----------|
| **Runtime** | React | 18+ | Latest stable with concurrent features |
| **Framework** | Next.js | 14+ (App Router) | Server capabilities + SSG for public pages |
| **SSR Strategy** | Hybrid | SSR for dynamic, SSG for static | Dynamic menus → SSR, static pages → SSG |

### State Management
- **Primary**: Context API + useReducer (cart, session state)
- **Persistence**: localStorage (no external DB for frontend)
- **Rationale**: Simple, no external dependencies, sufficient for cart complexity

**Alternative Considered**: Redux Toolkit rejected (overkill for current scope; can adopt if state grows)

### Styling
- **Primary**: Tailwind CSS (utility-first)
- **Rationale**: Fast development, minimal CSS, responsive design tokens built-in
- **Dark Mode**: Tailwind's dark: prefix for optional dark theme

### API Integration
- **HTTP Client**: TanStack Query (React Query)
  - Automatic caching and deduplication
  - Built-in retry logic (complements our exponential backoff)
  - Server state sync simplifies SSE integration
- **SSE Client**: Native Browser EventSource API
  - Simple, no dependencies
  - Sufficient for our SSE volume and complexity

### Testing Stack
- **Unit Testing**: Vitest + React Testing Library (>60% code coverage target)
- **Integration Testing**: React Testing Library for component integration
- **E2E Testing**: Playwright or Cypress for critical user flows (optional, not MVP)
- **Accessibility Testing**: axe-core in test pipeline (WCAG 2.1 AA)

### Build and Deployment
- **Build Tool**: Next.js built-in (Webpack)
- **Linting**: ESLint + Prettier
- **Typing**: TypeScript (strict mode)
- **Package Manager**: npm or yarn (prefer npm for simplicity)

---

## 6. Accessibility and Usability Requirements

### Web Accessibility (WCAG 2.1 Level AA)
- **Navigation**: Keyboard navigation for all interactive elements
- **Screen Readers**: Proper ARIA labels, semantic HTML
- **Color Contrast**: Minimum 4.5:1 for text, 3:1 for graphics
- **Focus Indicators**: Visible focus rings on all buttons/inputs
- **Form Labels**: Associated labels for all form fields

**Implementation**:
```tsx
<label htmlFor="quantity">Quantity</label>
<input id="quantity" type="number" aria-label="Item quantity" />
<button aria-label="Add to cart">Add</button>
```

### Mobile-First Design
- **Primary**: Smartphones and tablets (portrait orientation)
- **Secondary**: Desktop browsers
- **Breakpoints**: Tailwind defaults (sm, md, lg, xl)
- **Touch**: 48px minimum touch targets, no hover-only interactions

**Rationale**: Customers will primarily order via mobile while seated at tables.

---

## 7. Maintainability and Developer Experience

### Component Organization
**Directory Structure**:
```
src/
├── app/                        # Next.js App Router
│   ├── (auth)/                 # Auth segment (URL grouping)
│   ├── (customer)/             # Customer segment
│   │   ├── menu/page.tsx
│   │   ├── cart/page.tsx
│   │   └── history/page.tsx
│   └── layout.tsx
├── components/
│   ├── features/               # Feature-scoped
│   │   ├── Menu/
│   │   ├── Cart/
│   │   └── Order/
│   └── ui/                     # Reusable UI primitives
│       ├── Button.tsx
│       ├── Modal.tsx
│       └── Toast.tsx
├── hooks/                      # Custom React hooks
│   ├── useCart.ts
│   ├── useSession.ts
│   └── useSSE.ts
├── lib/                        # Utilities and helpers
│   ├── api.ts
│   └── storage.ts
├── types/                      # TypeScript types
│   ├── api.ts
│   └── domain.ts
└── styles/                     # Global styles
    └── globals.css
```

### Code Quality
- **Linting**: ESLint (airbnb-typescript config)
- **Formatting**: Prettier (enforced in pre-commit hook)
- **Type Safety**: TypeScript strict mode mandatory
- **Comments**: Only for non-obvious logic (why, not what)

### Error Handling
- **Error Boundaries**: React Error Boundary wrapper for screens
- **Logging**: Console.error for development, structured logging for production
- **User Feedback**: Toast notifications for recoverable errors, error pages for fatal
- **External Tracking**: Basic error tracking (no external service required for MVP)

---

## 8. Integration and Communication

### API Communication
**Pattern**: Request → Validate → Cache → Display

```typescript
// Example: Fetch menus
const { data: menus, isLoading, error } = useQuery({
  queryKey: ['menus', storeId],
  queryFn: () => fetch(`/api/menus?storeId=${storeId}`).then(r => r.json()),
  staleTime: 5 * 60 * 1000,  // 5 min cache validity
  retry: 3,                   // Auto-retry up to 3 times
})
```

### SSE Real-Time Streams
**Pattern**: EventSource → Parse Events → Update State

```typescript
// Example: Connect to order updates
useEffect(() => {
  const sse = new EventSource(`/api/stream/order-updates?sessionId=${sessionId}`)
  
  sse.addEventListener('order-status', (event) => {
    const update = JSON.parse(event.data)
    setOrderStatus(update)
  })
  
  sse.addEventListener('error', () => {
    sse.close()
    // Auto-reconnect handled by SSE hook
  })
  
  return () => sse.close()
}, [sessionId])
```

### Data Validation
- **Request**: Validate user input before sending (client-side first)
- **Response**: Type-check API responses (TypeScript, runtime validation)
- **Errors**: Handle 400/401/500 gracefully with user-friendly messages

---

## 9. Compliance and Legal

### Analytics and Tracking
- **Scope**: Basic analytics (page views, key events)
- **Tools**: Google Analytics 4 (optional for MVP)
- **Privacy**: No tracking of sensitive customer data, GDPR-compliant
- **Cookie**: Session cookie or URL param (no persistent tracking)

### Internationalization (i18n)
- **MVP**: Korean-only interface
- **Future**: Placeholder for i18n framework (next-i18next or similar)
- **Not MVP**: Multi-language support deferred

---

## 10. Performance Baselines

### Lighthouse Targets (Google Lighthouse)
| Metric | Target |
|--------|--------|
| Performance | 80+ |
| Accessibility | 90+ |
| Best Practices | 90+ |
| SEO | 90+ |

### Bundle Size Targets
- **Initial Bundle**: <100KB (gzipped)
- **CSS**: <20KB (gzipped)
- **Vendor**: <50KB (gzipped, React + Next.js essentials)

---

## 11. Testing Strategy

### Unit Tests (>60% coverage)
- Component rendering and props
- Hook logic (useCart, useSession, useSSE)
- Utility functions (validation, calculations)

### Integration Tests
- Menu → Cart workflow
- Order creation → Confirmation
- SSE stream integration

### E2E Tests (Optional for MVP)
- Full customer journey (menu → order)
- Session persistence across tabs

### Accessibility Testing
- Automated axe-core checks in CI
- Manual keyboard navigation before release

---

## 12. Dependency List

### Core
- `react@18+`
- `next@14+`
- `react-dom@18+`

### State & Data
- `@tanstack/react-query` (HTTP client + caching)

### Styling
- `tailwindcss@3+`
- `tailwindcss/forms` (form component defaults)

### UI Components (if not building from scratch)
- `radix-ui` (headless components) — optional

### Development
- `typescript@5+`
- `eslint`, `prettier`
- `vitest`, `@testing-library/react`

---

## 13. Migration and Adoption Path

### Phase 1: Local Development
- Next.js with App Router, Tailwind CSS, Context API
- localStorage for persistence
- EventSource for SSE

### Phase 2: MVP Testing
- Deploy to staging with integration backend
- Verify SSE reconnection, performance, accessibility

### Phase 3: Production
- Optimize bundle size and performance
- Implement analytics and monitoring

---

## Non-Functional Requirement Summary

| Category | Requirement | Status |
|----------|-------------|--------|
| **Scalability** | Small concurrent load (<50 peak) | ✅ |
| **Performance** | UI <500ms, SSE <1s, Page load 2–5s | ✅ |
| **Availability** | Best effort, graceful degradation | ✅ |
| **Security** | Context-appropriate validation, XSS prevention | ✅ |
| **Tech Stack** | React 18+, Next.js 14+, Tailwind, TanStack Query | ✅ |
| **Testing** | Unit + Integration, >60% coverage | ✅ |
| **Maintainability** | Structured components, clear organization | ✅ |
| **Accessibility** | WCAG 2.1 Level AA | ✅ |
| **Mobile-First** | Primary target: smartphones/tablets | ✅ |
| **Compliance** | Basic analytics, Korean-only MVP | ✅ |

---

## Approval and Next Steps

**Status**: COMPLETE — Ready for review and approval

**Next Stage**: NFR Design (architectural patterns for NFR implementation)

