# Customer Frontend

Next.js + React 18 customer-facing table order frontend.

## Setup

### Prerequisites
- Node.js 18+
- npm or yarn

### Installation

```bash
npm install
```

### Environment Setup

Copy `.env.local.example` to `.env.local` and configure:

```bash
cp .env.local.example .env.local
```

Then edit `.env.local` with your API configuration:
```
NEXT_PUBLIC_API_BASE_URL=http://localhost:3001/api
NEXT_PUBLIC_SSE_BASE_URL=http://localhost:3001
```

## Development

Start the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Building

Build for production:

```bash
npm run build
npm run start
```

## Testing

Run tests:

```bash
npm run test
```

With coverage:

```bash
npm run test:coverage
```

## Code Quality

Lint and format:

```bash
npm run lint
npm run format
```

## Project Structure

```
src/
├── app/                # Next.js App Router routes
├── components/         # React components
│   ├── features/      # Feature screens (Menu, Cart, Order)
│   ├── ui/            # UI primitives (Button, Modal, Toast)
│   └── index.ts
├── context/           # React context providers (Cart, Session, Notification)
├── hooks/             # Custom hooks (network, SSE, storage)
├── lib/               # Utilities (API client, validators)
├── styles/            # Global styles
└── types/             # TypeScript type definitions
```

## Architecture

### State Management
- **Cart**: Context API + localStorage persistence
- **Session**: Context API + localStorage persistence
- **Notifications**: Context API

### API Integration
- **TanStack Query**: HTTP caching, state sync
- **EventSource**: Real-time SSE streams

### Error Handling
- **Error Boundaries**: Component-level error catching
- **Centralized Error Handler**: Notification-based error routing

### Performance
- **Strategic Memoization**: Heavy components only
- **Lazy Image Loading**: Intersection Observer
- **Code Splitting**: Per-route splitting via Next.js

### Accessibility
- **WCAG 2.1 Level AA**: Keyboard nav, screen readers, contrast
- **Radix UI**: Accessible component library
- **Focus Management**: Visible focus indicators

## Key Features

- ✅ Session initialization with table/store selection
- ✅ Real-time menu browsing with category filtering
- ✅ Cart management with persistence
- ✅ Order creation with confirmation
- ✅ Order history with real-time tracking
- ✅ Network resilience (auto-retry, queuing)
- ✅ Dark mode support
- ✅ Accessibility compliant

## Related

- Backend: `apps/backend/`
- Admin Frontend: `apps/admin-frontend/`
- Database: `apps/database/`
