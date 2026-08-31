# Unit 1: Customer Frontend - Code Generation Plan

**Unit**: Customer Frontend (Next.js)  
**Phase**: CONSTRUCTION  
**Stage**: Code Generation - PART 1 (Planning)  
**Date**: 2026-08-31  
**Status**: PLANNING

---

## Unit Context

### Unit Overview
- **Name**: Customer Frontend
- **Type**: Web Frontend (Next.js React)
- **Technology**: React 18+, Next.js 14+ (App Router), TypeScript, Tailwind CSS
- **Responsibility**: Provide customer-facing UI for table-based restaurant ordering
- **Scope**: Menu browsing, cart management, order placement, order tracking, real-time updates

### Stories Implemented by Unit
**Customer Journey Stories** (16 stories):
- US-C-001: Session initialization on table URL access
- US-C-002: Menu display with category filtering
- US-C-003: Menu item detail modal with add to cart
- US-C-004: Cart state management and persistence
- US-C-005: Cart quantity updates and item removal
- US-C-006: Cart total calculation
- US-C-007: Empty cart action
- US-C-008: Order creation with cart validation
- US-C-009: Order confirmation display
- US-C-010: Order history retrieval
- US-C-011: Order status tracking via SSE
- US-C-012: Real-time menu updates via SSE
- US-C-013: Session expiry detection
- US-C-014: Network failure recovery
- US-C-015: Cart recovery on session expiry
- US-C-016: Multiple order management

**Extension Stories** (Integrated):
- Security: Session validation, XSS prevention
- Resiliency: Auto-reconnection, error recovery
- Testing: Unit + integration tests for critical logic

### Unit Dependencies
- **Backend**: Express API (Unit 3) — REST endpoints for menus, orders
- **Backend**: Database (Unit 4) — SQLite schema for menu items, orders
- **Integration Contract**: Defined in `aidlc-docs/inception/application-design/integration-contract.md`
  - REST API endpoints (GET /api/menus, POST /api/orders, etc.)
  - SSE streams (/api/stream/customer-stream)
  - Error codes and HTTP status conventions
  - JWT/sessionId authentication format

### Interfaces Implemented
- **REST API Client**: Fetch menus, create orders, get order history
- **SSE Streams**: Listen to menu updates, order status changes
- **localStorage**: Persist cart and session state
- **Context API**: Share state across components

### Database Entities (None directly - frontend only)
Frontend consumes:
- Menu, MenuItem, Category (read-only from backend)
- Order, OrderItem, OrderHistory (CRUD via API)
- TableSession (read-only, managed by backend)

---

## Code Generation Structure

### Project Type: Greenfield Multi-Unit (Monolith with Per-Unit Separation)

**Structure Pattern**:
```
/Users/suntae/development/table-order/
├── apps/
│   ├── customer-frontend/     # Unit 1 (THIS UNIT)
│   │   ├── src/
│   │   │   ├── app/           # Next.js App Router
│   │   │   ├── components/
│   │   │   ├── hooks/
│   │   │   ├── context/
│   │   │   ├── lib/
│   │   │   ├── types/
│   │   │   └── styles/
│   │   ├── public/
│   │   ├── tests/
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   ├── tailwind.config.js
│   │   └── next.config.js
│   ├── admin-frontend/        # Unit 2 (Future)
│   ├── backend/               # Unit 3 (Future)
│   └── database/              # Unit 4 (Future)
├── aidlc-docs/               # Documentation only
└── shared/                    # Shared types/utils (optional)
```

### Code Location Rules
- **Application Code**: `/Users/suntae/development/table-order/apps/customer-frontend/`
- **Documentation**: `aidlc-docs/construction/unit-1-customer-frontend/code/`
- **Config Files**: `apps/customer-frontend/` root
- **Tests**: `apps/customer-frontend/tests/`

---

## Detailed Code Generation Steps

### PART 1: PROJECT STRUCTURE SETUP (Greenfield)

#### Step 1: Create Next.js Project Structure
- [ ] Create base directory: `apps/customer-frontend/`
- [ ] Create subdirectories:
  - `src/app/` (Next.js App Router routes)
  - `src/components/` (React components)
  - `src/hooks/` (Custom hooks)
  - `src/context/` (Context providers)
  - `src/lib/` (Utilities, API, helpers)
  - `src/types/` (TypeScript type definitions)
  - `src/styles/` (Global styles)
  - `public/` (Static assets)
  - `tests/` (Test files)
- [ ] Generate `package.json` with dependencies:
  - Production: react, react-dom, next, @tanstack/react-query, tailwindcss, @radix-ui/*
  - Dev: typescript, tailwindcss, postcss, autoprefixer, prettier, eslint, vitest, @testing-library/react

#### Step 2: Generate Configuration Files
- [ ] `tsconfig.json` — TypeScript strict mode, path aliases (@/*)
- [ ] `next.config.js` — Image optimization, CSS compression
- [ ] `tailwind.config.js` — Tailwind theme, Radix UI plugin
- [ ] `postcss.config.js` — PostCSS + autoprefixer
- [ ] `.eslintrc.json` — ESLint with airbnb-typescript
- [ ] `prettier.config.js` — Prettier formatting rules
- [ ] `.env.local` (example) — Environment variables

#### Step 3: Generate Root Layout and Global Styles
- [ ] `src/app/layout.tsx` — Root layout with providers (QueryClient, Cart, Session, Notification, ErrorBoundary)
- [ ] `src/styles/globals.css` — Global Tailwind styles, CSS variables, typography

---

### PART 2: RESILIENCE & PERSISTENCE INFRASTRUCTURE

#### Step 4: Generate Core Custom Hooks (Resilience)
- [ ] `src/hooks/useNetworkStatus.ts` — Online/offline detection
- [ ] `src/hooks/useSSE.ts` — EventSource with exponential backoff reconnection
- [ ] `src/hooks/useLocalStorage.ts` — localStorage with auto-sync
- [ ] `src/hooks/useOrderRetry.ts` — Queue + retry on reconnection
- [ ] `src/hooks/useSessionValidation.ts` — Dual validation (local + server)
- [ ] `src/hooks/useErrorHandler.ts` — Centralized error routing
- [ ] `src/hooks/index.ts` — Export all hooks

#### Step 5: Generate Performance Optimization Hooks
- [ ] `src/hooks/useDebounce.ts` — Debounce frequent updates
- [ ] `src/hooks/useLazyImage.ts` — Lazy-load images via IntersectionObserver
- [ ] `src/hooks/useQueryCache.ts` — TanStack Query cache invalidation

#### Step 6: Generate Security Hooks
- [ ] `src/hooks/useSanitizedContent.ts` — XSS prevention with sanitization

#### Step 7: Generate Accessibility Hooks
- [ ] `src/hooks/useAccessibility.ts` — Keyboard detection, focus management

---

### PART 3: STATE MANAGEMENT (Context Providers)

#### Step 8: Generate Context Providers
- [ ] `src/context/CartContext.tsx` — Cart state + reducer + localStorage sync
- [ ] `src/context/SessionContext.tsx` — Session state + validation
- [ ] `src/context/NotificationContext.tsx` — Global toast/notification queue
- [ ] `src/context/index.ts` — Export all contexts

#### Step 9: Generate Provider Wrapper
- [ ] `src/app/providers.tsx` — Compose all providers in correct hierarchy

---

### PART 4: API & DATA FETCHING

#### Step 10: Generate API Client & Configuration
- [ ] `src/lib/api.ts` — TanStack Query client setup + error handling + interceptors
- [ ] `src/lib/storage.ts` — localStorage utility functions
- [ ] `src/lib/validators.ts` — Runtime validation for API responses (zod)

#### Step 11: Generate API Hooks
- [ ] `src/hooks/useMenus.ts` — Fetch menus + SSE integration
- [ ] `src/hooks/useCreateOrder.ts` — Order submission (pessimistic)
- [ ] `src/hooks/useOrders.ts` — Fetch order history + real-time tracking
- [ ] `src/hooks/useApi.ts` — Generic API call wrapper

#### Step 12: Generate Type Definitions
- [ ] `src/types/domain.ts` — Domain models (Menu, Cart, Order, etc.)
- [ ] `src/types/api.ts` — API request/response types
- [ ] `src/types/index.ts` — Export all types

---

### PART 5: COMPONENTS - LAYOUT & STRUCTURE

#### Step 13: Generate Layout Components
- [ ] `src/app/(customer)/layout.tsx` — Customer-facing layout wrapper
- [ ] `src/components/Layout.tsx` — App shell (header, footer, connectivity status)
- [ ] `src/components/Header.tsx` — Header with connectivity indicator
- [ ] `src/components/ErrorBoundary.tsx` — Multi-level error boundary
- [ ] `src/components/ErrorFallback.tsx` — Error display UI
- [ ] `src/components/ConnectivityIndicator.tsx` — Network status badge

#### Step 14: Generate UI Components (Primitives)
- [ ] `src/components/ui/Button.tsx` — Styled button with loading state
- [ ] `src/components/ui/Modal.tsx` — Modal dialog wrapper
- [ ] `src/components/ui/Toast.tsx` — Toast notification UI
- [ ] `src/components/ui/Spinner.tsx` — Loading spinner
- [ ] `src/components/ui/Input.tsx` — Form input field
- [ ] `src/components/ui/Select.tsx` — Dropdown select (Radix UI based)

---

### PART 6: COMPONENTS - CUSTOMER SCREENS

#### Step 15: Generate Menu Screen
- [ ] `src/app/(customer)/menu/page.tsx` — Menu screen layout
- [ ] `src/components/features/Menu/MenuScreen.tsx` — Menu page component
- [ ] `src/components/features/Menu/MenuList.tsx` — Menu items list
- [ ] `src/components/features/Menu/MenuItem.tsx` — Single menu item card
- [ ] `src/components/features/Menu/MenuItemDetail.tsx` — Item detail modal
- [ ] `src/components/features/Menu/CategoryFilter.tsx` — Category dropdown filter

**Story Coverage**: US-C-002, US-C-003, US-C-012

#### Step 16: Generate Cart Screen
- [ ] `src/app/(customer)/cart/page.tsx` — Cart screen layout
- [ ] `src/components/features/Cart/CartScreen.tsx` — Cart page component
- [ ] `src/components/features/Cart/CartItems.tsx` — Cart items list
- [ ] `src/components/features/Cart/CartItem.tsx` — Single cart item row
- [ ] `src/components/features/Cart/CartTotal.tsx` — Total calculation display
- [ ] `src/components/features/Cart/CartActions.tsx` — Action buttons (clear, submit)

**Story Coverage**: US-C-004, US-C-005, US-C-006, US-C-007

#### Step 17: Generate Order Creation & Confirmation
- [ ] `src/components/features/Order/OrderConfirmModal.tsx` — Order confirmation dialog
- [ ] `src/components/features/Order/OrderSubmitButton.tsx` — Submit button with loading
- [ ] `src/components/features/Order/OrderSuccess.tsx` — Order success page
- [ ] `src/components/features/Order/OrderError.tsx` — Order error recovery UI

**Story Coverage**: US-C-008, US-C-009

#### Step 18: Generate Order History Screen
- [ ] `src/app/(customer)/history/page.tsx` — Order history layout
- [ ] `src/components/features/OrderHistory/OrderHistoryScreen.tsx` — History page
- [ ] `src/components/features/OrderHistory/OrderList.tsx` — Orders list
- [ ] `src/components/features/OrderHistory/OrderCard.tsx` — Single order card
- [ ] `src/components/features/OrderHistory/OrderStatus.tsx` — Status display with real-time updates

**Story Coverage**: US-C-010, US-C-011, US-C-016

#### Step 19: Generate Session & Initialization
- [ ] `src/app/page.tsx` — Landing page (redirect to session init)
- [ ] `src/app/init/page.tsx` — Session initialization page
- [ ] `src/components/features/Session/SessionInitializer.tsx` — Session setup
- [ ] `src/components/features/Session/TableSelection.tsx` — Table QR/URL entry
- [ ] `src/components/features/Session/SessionExpiry.tsx` — Expiry notification

**Story Coverage**: US-C-001, US-C-013, US-C-015

---

### PART 7: UNIT TESTING (Core Components)

#### Step 20: Generate Hook Tests
- [ ] `tests/hooks/useNetworkStatus.test.ts` — Network status detection
- [ ] `tests/hooks/useSSE.test.ts` — SSE reconnection logic
- [ ] `tests/hooks/useLocalStorage.test.ts` — localStorage persistence
- [ ] `tests/hooks/useCart.test.ts` — Cart context and calculations
- [ ] `tests/hooks/useOrderRetry.test.ts` — Order queuing and retry

**Coverage Goal**: >60% line coverage for core logic

#### Step 21: Generate Component Tests
- [ ] `tests/components/MenuItem.test.tsx` — Menu item rendering + interaction
- [ ] `tests/components/CartItem.test.tsx` — Cart item quantity updates
- [ ] `tests/components/OrderConfirmModal.test.tsx` — Order submission flow
- [ ] `tests/components/ErrorBoundary.test.tsx` — Error catching behavior

#### Step 22: Generate Integration Tests
- [ ] `tests/integration/menu-to-cart.test.tsx` — Add item to cart workflow
- [ ] `tests/integration/cart-to-order.test.tsx` — Order creation workflow
- [ ] `tests/integration/order-tracking.test.tsx` — Real-time order updates

#### Step 23: Generate Accessibility Tests
- [ ] `tests/accessibility/keyboard-navigation.test.ts` — Keyboard nav testing with axe-core
- [ ] `tests/accessibility/screen-reader.test.ts` — Screen reader compatibility

---

### PART 8: DOCUMENTATION & DEPLOYMENT

#### Step 24: Generate Documentation
- [ ] `aidlc-docs/construction/unit-1-customer-frontend/code/architecture-overview.md` — Component architecture
- [ ] `aidlc-docs/construction/unit-1-customer-frontend/code/setup-guide.md` — Development setup
- [ ] `aidlc-docs/construction/unit-1-customer-frontend/code/component-guide.md` — Component inventory
- [ ] `aidlc-docs/construction/unit-1-customer-frontend/code/api-integration.md` — API integration guide
- [ ] `aidlc-docs/construction/unit-1-customer-frontend/code/testing-guide.md` — Testing approach
- [ ] `README.md` (in apps/customer-frontend/) — Project readme with instructions

#### Step 25: Generate Build Configuration
- [ ] `apps/customer-frontend/Dockerfile` (optional) — Docker image for deployment
- [ ] `apps/customer-frontend/.env.example` — Environment template
- [ ] `apps/customer-frontend/build-instructions.md` — Build & run commands

---

### PART 9: VERIFICATION & SUMMARY

#### Step 26: Generate Code Summary
- [ ] `aidlc-docs/construction/unit-1-customer-frontend/code/generated-files-summary.md` — Complete file inventory
- [ ] Verify all generated files match plan
- [ ] Verify no duplicate files created
- [ ] Verify all stories mapped to components

---

## Summary

### Total Steps: 26

### Generation Order
1. **Project Setup** (Steps 1-3): Structure, config, layout
2. **Infrastructure** (Steps 4-9): Hooks, contexts, providers
3. **API Layer** (Steps 10-12): Client, hooks, types
4. **Components** (Steps 13-19): Layout, UI, screens
5. **Testing** (Steps 20-23): Unit, integration, accessibility
6. **Documentation** (Steps 24-26): Docs, deployment, summary

### File Count Estimate
- **Configuration Files**: 8 (tsconfig, next.config, tailwind, etc.)
- **Hook Files**: 15 (custom hooks + exports)
- **Context Files**: 4 (contexts + wrapper)
- **Component Files**: 30+ (layouts, UI, features, screens)
- **Type Files**: 3 (domain, API, exports)
- **Test Files**: 15+ (unit, integration, accessibility)
- **Utility Files**: 3 (API client, storage, validators)
- **Documentation Files**: 6 + README
- **Total**: ~90-100 files

### Expected Coverage
- ✅ All 16 customer journey stories implemented
- ✅ All extension stories integrated (security, resiliency)
- ✅ >60% test coverage for critical logic
- ✅ WCAG 2.1 Level AA accessibility
- ✅ SSE real-time integration
- ✅ Error resilience patterns
- ✅ Performance optimization (memoization, lazy-loading)

---

## Approval Required

**Ready for Code Generation?** 

Proceed with all 26 steps as outlined above to generate complete Next.js customer frontend with:
- Full component hierarchy (layouts, UI, screens)
- Custom hooks for resilience, performance, security
- Context-based state management
- API integration with TanStack Query
- Real-time SSE integration
- Comprehensive unit + integration tests
- Accessibility compliance (WCAG 2.1 AA)
- Complete documentation

