# Unit 1: Customer Frontend - NFR Design Plan

**Unit**: Customer Frontend (Next.js)  
**Phase**: CONSTRUCTION  
**Stage**: NFR Design  
**Status**: PLANNING GATE

---

## Overview

This plan translates NFR Requirements into concrete design patterns and logical components for Unit 1 (Customer Frontend). The NFR stage identified key non-functional characteristics; now we design HOW to achieve them through patterns, components, and architectural strategies.

**NFR Design Context**:
- Small-scale deployment (1–10 customers/table, <50 concurrent)
- Real-time SSE integration with aggressive reconnection
- localStorage-based persistence and resilience
- Client-driven performance optimization
- WCAG 2.1 Level AA accessibility compliance

---

## Assessment Plan: NFR Design Question Categories

### Step 1: Analyze NFR Requirements ✅
- **Status**: Complete
- **Key Findings from NFR Requirements**:
  - **Resilience**: Auto-retry on network failure, SSE reconnection (exponential backoff)
  - **Scalability**: Small carts (3-10 items), single concurrent orders, state-driven scaling
  - **Performance**: UI <500ms, SSE <1s, page load 2-5s
  - **Security**: Context-appropriate validation, backend-trust model
  - **Components**: Context API, localStorage, EventSource, TanStack Query

---

### Step 2: Generate NFR Design Questions

**DIRECTIVE**: Please answer all questions below to establish NFR design patterns and logical components for Unit 1. These answers will drive resilience patterns, caching strategies, error handling, accessibility components, and performance optimizations.

---

#### Category A: Resilience Patterns

**Q1: Network Failure Recovery**

When the user's connection fails (or network becomes slow), how should the frontend handle cart changes?

A) Optimistic updates: Update UI immediately, queue API call, retry on reconnection with conflict resolution  
B) Pessimistic: Show loading spinner, wait for server confirmation before UI update  
C) Hybrid: Optimistic for cart changes, pessimistic for order submission  
D) Unsure / depends on the operation  

[Answer]: C 

---

**Q2: SSE Stream Disconnection Handling**

When the SSE stream disconnects (beyond max retries), how should the frontend notify the user and recover?

A) Silent fallback: Auto-degrade to polling API for critical updates (every 5-10s)  
B) Visible notification: Show "Disconnected" badge, disable real-time features, offer manual refresh  
C) Hard fail: Show error modal, require manual page reload  
D) No explicit handling / continue without real-time updates  

[Answer]: B 

---

**Q3: Local State vs. Server State Conflicts**

If the user has cart items in localStorage but the backend session is expired, how should we resolve the conflict?

A) Preserve local state: Recover cart items and create new session (optimistic)  
B) Clear local state: Require user to re-add items from scratch  
C) Prompt user: Ask if they want to recover cart or start fresh  
D) Depends on the scenario / flexible  

[Answer]: A 

---

**Q4: Error Recovery for Failed Orders**

If order submission fails (500 error, timeout, etc.), how should we allow retry?

A) Auto-retry immediately (up to 3 times with exponential backoff)  
B) User-initiated retry (show error modal with "Retry" button)  
C) Queue for later: Save order to localStorage, retry on reconnection  
D) Multiple mechanisms: Auto-retry first, fallback to user-initiated  

[Answer]: D 

---

#### Category B: Scalability Patterns

**Q5: Cart State Scaling Strategy**

As cart items accumulate (up to 10 items), how should we optimize state updates?

A) No optimization: Simple state re-renders for every change (accept performance penalty)  
B) Memoization: useMemo for cart totals, useCallback for handlers  
C) Immutable updates: Use immer for cleaner reducer logic  
D) Consider all: Memoization + immutable patterns  

[Answer]: D 

---

**Q6: Menu Data Caching Strategy**

Menu data is fetched once and updated via SSE. How long should we cache it locally before considering it stale?

A) No caching: Always fetch fresh from server on page load  
B) Session cache: Cache for duration of session (16 hours)  
C) Time-based: Cache for 5-10 minutes, then refresh  
D) Hybrid: Cache for 10 min, or on manual refresh, plus SSE updates  

[Answer]: D 

---

**Q7: Multiple Concurrent Orders**

Should the frontend support displaying/managing multiple concurrent orders?

A) Single order: Focus on one order at a time (simpler UX, MVP)  
B) Multiple orders: Show all active orders in a list/tab view  
C) Configurable: Depends on store preferences  
D) Unsure / out of scope for Unit 1  

[Answer]: A 

---

#### Category C: Performance Patterns

**Q8: UI Component Re-render Optimization**

Which approach best matches our performance target (<500ms interaction latency)?

A) Aggressive memoization: Every component uses React.memo, useMemo, useCallback  
B) Strategic memoization: Only for heavy components (cart total, order list)  
C) No optimization: Trust React's default batching and concurrent rendering  
D) Profiling-based: Measure first, optimize only bottlenecks  

[Answer]: B 

---

**Q9: Image Optimization**

How should menu item images be handled to achieve <2s page load?

A) Lazy load: images load on-demand as user scrolls  
B) Progressive: Low-res placeholder → high-res background load  
C) Optimization only: Compress and format (WebP/AVIF) but load on page load  
D) Defer: Load images only when menu screen opens  

[Answer]: A 

---

**Q10: SSE Message Buffering**

If SSE sends multiple updates in rapid succession (e.g., menu changes from 5 items), how should we handle batching?

A) Process each immediately: Update UI for each event (may flicker)  
B) Batch updates: Collect messages within 100ms window, apply together  
C) Debounce: Wait for stream to quiet down, then apply latest state  
D) No batching / immediate processing acceptable  

[Answer]: B 

---

#### Category D: Security Patterns

**Q11: XSS Prevention Pattern**

For dynamic content (menu names, order status), what is the primary defense pattern?

A) Input sanitization: Sanitize all user/dynamic content before render (DOMPurify)  
B) Output escaping: Rely on React's JSX auto-escaping (no dangerouslySetInnerHTML)  
C) CSP headers: Rely on Content-Security-Policy to block inline scripts  
D) Layered: Output escaping + CSP + selective sanitization  

[Answer]: D 

---

**Q12: Session Validation Pattern**

How should we validate sessionId before each API call?

A) Header validation: Include sessionId in request header; server validates  
B) Local validation: Check localStorage timestamp before sending, reject if expired  
C) Dual validation: Check locally, but server is source of truth  
D) Server-only: No client validation; let server reject invalid sessions  

[Answer]: C 

---

**Q13: localStorage Encryption**

Should sensitive data in localStorage be encrypted?

A) Yes: Encrypt sessionId and cart data (e.g., with tweetnacl.js)  
B) No: Only store non-sensitive data, accept XSS risk as unavoidable  
C) Selective: Encrypt sessionId only (most sensitive)  
D) Not required / out of scope for MVP  

[Answer]: D 

---

#### Category E: Logical Components & Infrastructure

**Q14: Error Boundary Strategy**

Should we use Error Boundaries at multiple levels or single top-level boundary?

A) Single boundary: Wrap entire app, catch all errors, show fallback UI  
B) Granular: One boundary per major feature (Menu, Cart, History)  
C) Hybrid: Granular boundaries within app, top-level as safety net  
D) No Error Boundaries: Rely on try-catch at component level  

[Answer]: C 

---

**Q15: State Persistence Pattern**

How should we persist cart state to localStorage?

A) Auto-save on every change (immediate sync)  
B) Debounced save (batched every 500ms)  
C) On-demand save: Only on explicit "Save" action  
D) Hybrid: Auto-save cart items, on-demand for full state  

[Answer]: A 

---

**Q16: Data Validation Layer**

Where should API response validation occur?

A) Client-side: Parse and validate all responses (zod, yup)  
B) Server-only: Trust server responses, no client validation  
C) Hybrid: Validate critical fields (orderId, amounts), trust rest  
D) TypeScript-only: Rely on types for structure, no runtime validation  

[Answer]: C 

---

**Q17: Analytics and Monitoring Component**

Should Unit 1 include a monitoring/analytics layer?

A) Full logging: Capture all user actions, API calls, errors to external service  
B) Basic events: Track key events (menu loaded, order submitted, error)  
C) Console logging only: Development debugging via console.log  
D) No monitoring / out of scope  

[Answer]: B 

---

**Q18: Accessibility Component Patterns**

How should we ensure WCAG 2.1 Level AA compliance across components?

A) Built-in: Every component includes ARIA labels, semantic HTML from start  
B) Audit-driven: Build components, run accessibility audit, fix issues  
C) Library-based: Use accessible component library (Radix UI) and customize  
D) Manual testing: QA team manually tests keyboard nav and screen readers  

[Answer]: C 

---

#### Category F: Integration & Communication Patterns

**Q19: API Client Pattern**

How should we structure API calls (within Unit 1 only)?

A) Centralized hooks: Custom hooks for each endpoint (useMenus, useCreateOrder)  
B) Centralized client: api.ts with fetch function, hooks just wrap them  
C) Direct fetch: Components call fetch directly with error handling  
D) Custom wrapper: Fetch wrapper with retry, logging, and error normalization  

[Answer]: A 

---

**Q20: SSE Reconnection Pattern**

Should SSE reconnection logic live in a custom hook or a service?

A) Custom hook: useSSE hook manages connection, reconnection, error handling  
B) Service: SSEService singleton manages connections, hook just subscribes  
C) Context: SSEProvider context wraps app, manages all streams  
D) Mixed: Different strategies for different streams  

[Answer]: A 

---

#### Category G: Performance Monitoring

**Q21: Web Vitals Tracking**

Should we measure and track Core Web Vitals (LCP, INP, CLS)?

A) Yes, full tracking: Capture all metrics, send to analytics dashboard  
B) Development only: Log metrics to console in dev, disabled in production  
C) Selective: Track only INP (interaction latency) and LCP (page load)  
D) No tracking / out of scope  

[Answer]: C 

---

**Q22: Bundle Size Monitoring**

Should we enforce bundle size budgets in the build process?

A) Strict budget: Fail build if bundle exceeds 100KB (gzipped)  
B) Warnings only: Log warning but allow over-budget builds  
C) No enforcement / rely on manual Lighthouse checks  
D) Flexible / depends on deployment strategy  

[Answer]: B 

---

#### Category H: Accessibility Deep Dive

**Q23: Keyboard Navigation Pattern**

How should keyboard navigation be tested and enforced?

A) Automated: axe-core accessibility checks in CI/CD  
B) Manual: QA team performs keyboard navigation testing before release  
C) Both: Automated checks + manual testing on critical flows  
D) Not required / optional  

[Answer]: C 

---

**Q24: Dark Mode Implementation**

Should we implement dark mode support?

A) Yes: Full dark mode with theme toggle  
B) System preference: Respect user's OS dark mode preference  
C) No: Light mode only (MVP)  
D) Optional / future enhancement  

[Answer]: B 

---

---

## Next Steps

1. **Please answer all 24 questions above** by filling in each `[Answer]:` field
2. Once all answers are received, AI will:
   - Analyze for consistency and ambiguities
   - Raise clarification questions if needed
   - Generate NFR Design Patterns document
   - Generate Logical Components document
3. You will review and approve before proceeding to **Code Generation**

---

## Completion Criteria

✅ All 24 questions answered  
✅ No contradictions or ambiguities in answers  
✅ Design patterns finalized (resilience, performance, security, scalability)  
✅ Logical components identified (Error Boundaries, custom hooks, services)  

