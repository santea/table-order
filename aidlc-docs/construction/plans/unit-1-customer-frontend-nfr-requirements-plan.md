# Unit 1: Customer Frontend - NFR Requirements Assessment Plan

**Unit**: Customer Frontend (Next.js)  
**Phase**: CONSTRUCTION  
**Stage**: NFR Requirements  
**Status**: PLANNING GATE

---

## Overview

This plan identifies non-functional requirements for Unit 1 (Customer Frontend) based on the functional design established. Unit 1 implements a real-time, session-based UI for customers to browse menus, manage cart, and place orders using SSE for live updates.

**Functional Design Context**:
- Real-time SSE integration for menu updates and order tracking
- localStorage-based cart persistence
- Client-side validation and calculation
- Session-based architecture (no per-customer auth)
- Multiple concurrent orders possible

---

## Assessment Plan: NFR Question Categories

### Step 1: Analyze Functional Design ✅
- **Status**: Complete
- **Key Findings**:
  - Real-time requirement: SSE streams, auto-reconnection on failure
  - Scalability: Multiple concurrent customers per table
  - Performance: Client-side calcs, responsive cart updates
  - Availability: Session resilience, reconnection handling
  - Security: Session validation, XSS prevention in dynamic content

---

### Step 2: Generate NFR Assessment Questions

**DIRECTIVE**: Please answer all questions below to establish NFR requirements and tech stack choices for Unit 1. These answers will drive performance, scalability, availability, and architectural decisions.

---

#### Category A: Scalability Requirements

**Q1: Expected Concurrent Users and Growth**

When this system goes live (or in beta), what do you anticipate for concurrent customer usage patterns?

A) Small scale: 1–10 customers per table/store, <50 total concurrent at peak  
B) Medium scale: 10–50 customers per table, 50–500 concurrent at peak  
C) Large scale: 50+ customers per table, 500+ concurrent at peak  
D) Unsure / it will vary significantly by store  

[Answer]: A 

---

**Q2: Cart and Order Volume Scaling**

How should the frontend handle varying cart sizes and order volumes?

A) Small carts (3–10 items typical), single order per session, minimal re-rendering  
B) Medium carts (10–30 items), multiple sequential orders, occasional re-rendering  
C) Large carts (30+ items), frequent updates, optimized memoization needed  
D) Dependent on store size / unknown  

[Answer]: A 

---

#### Category B: Performance Requirements

**Q3: UI Responsiveness and Interaction Latency**

What is your target response time for customer interactions (menu clicks, cart updates, order submission)?

A) Fast: <200ms (perceived instant)  
B) Standard: 200–500ms (normal web app feel)  
C) Slower acceptable: 500ms–2s (tolerable for lower-bandwidth networks)  
D) No specific requirement / flexible  

[Answer]: B 

---

**Q4: SSE Real-Time Update Latency**

When the backend sends a real-time update (menu change, order status, new session event), what is your acceptable latency for the frontend to reflect it?

A) Immediate: <1 second  
B) Near-real-time: 1–5 seconds  
C) Soft real-time: 5–15 seconds  
D) Not critical / async updates acceptable  

[Answer]: A 

---

**Q5: Page Load and Initial Render Time**

What is your target page load time when a customer first accesses the menu?

A) Fast: <2 seconds (first meaningful paint)  
B) Standard: 2–5 seconds  
C) Acceptable: 5–10 seconds  
D) No specific target  

[Answer]: B 

---

#### Category C: Availability and Reliability

**Q6: Session Resilience and Network Failures**

How should the frontend behave if the customer loses network connectivity during an order?

A) Auto-save to localStorage, auto-retry on reconnection, no user action required  
B) Notify user of failure, provide manual retry button  
C) Lose draft/cart data, restart session on reconnection  
D) Depends on the scenario  

[Answer]: A 

---

**Q7: SSE Reconnection Strategy**

If the SSE stream disconnects (network hiccup, server restart), how aggressively should the frontend attempt to reconnect?

A) Immediate retry (exponential backoff: 1s, 2s, 4s, 8s, max 30s)  
B) Gentle retry (exponential backoff: 5s, 10s, 20s, max 2 min)  
C) Manual reconnection only (user initiates refresh)  
D) Flexible / depends on store policy  

[Answer]: A 

---

**Q8: Uptime Expectations**

What is your target uptime for the customer frontend?

A) Best effort / not specified  
B) 99.0% (roughly 9 hours downtime/month)  
C) 99.5% (roughly 3.6 hours downtime/month)  
D) 99.9% or higher (serious SLA requirement)  

[Answer]: A 

---

#### Category D: Security Requirements

**Q9: Input Validation and XSS Prevention**

For user-generated or dynamic content displayed in the frontend (menu names, descriptions, order status messages), how stringent should XSS prevention be?

A) Strict sanitization: All content escaped/sanitized before render  
B) Context-appropriate: Sanitize user inputs, trust backend data  
C) Trust backend: Backend ensures safe data, frontend renders as-is  
D) Unknown / default approach acceptable  

[Answer]: B 

---

**Q10: Session Security and Token Validation**

For customer sessions (identified by sessionId), should the frontend validate/refresh session tokens periodically, or trust the server entirely?

A) Frontend validates on every API call (if token provided)  
B) Frontend accepts server's session management, validates expiry locally only  
C) Frontend has no validation logic, purely server-driven  
D) No preference / flexible  

[Answer]: B 

---

**Q11: Data Storage (localStorage) Security**

Given that cart and sessionId are stored in localStorage, are there compliance or security concerns (e.g., PCI-DSS, GDPR) that should influence what data is stored?

A) No sensitive data stored, localStorage is acceptable  
B) Non-sensitive customer data only (sessionId, cart items by ID)  
C) Sensitive data prohibited (no payment info, personal details)  
D) Unknown / need guidance  

[Answer]: A 

---

#### Category E: Tech Stack and Framework Choices

**Q12: Frontend Framework Selection**

The functional design specifies Next.js. Are there any constraints or preferences around:
- React 18+ for latest concurrent features?
- Next.js 14+ (App Router) vs. Pages Router?
- Server-side rendering (SSR) vs. static export (SSG)?

A) Latest stable (React 18+, Next.js 14+, App Router, hybrid SSR/SSG)  
B) Proven stable (React 18, Next.js 13–14, flexible SSR/SSG)  
C) Lightweight (minimal framework, focus on client-side, SSG preferred)  
D) No preference / adopt recommended best practices  

[Answer]: A 

---

**Q13: State Management and Persistence**

For cart and session state, the functional design uses Context API + localStorage. Should we consider alternatives?

A) Context API + localStorage is optimal for this scope (simple, no external deps)  
B) Consider Redux Toolkit for complex state (if cart/session logic grows)  
C) Zustand or Jotai for lighter-weight state (if performance is critical)  
D) Whatever works / no strong preference  

[Answer]: A 

---

**Q14: CSS and Styling Approach**

For Unit 1 UI, what styling approach is preferred?

A) Tailwind CSS (utility-first, minimal CSS, fast development)  
B) CSS Modules (scoped, no conflicts, traditional CSS)  
C) styled-components or emotion (CSS-in-JS, dynamic styles)  
D) Plain CSS or no preference  

[Answer]: A 

---

**Q15: Testing Strategy for Frontend (Scope)**

What level of test coverage is expected for Unit 1 frontend?

A) Full coverage: Unit + integration + E2E (>80% code coverage)  
B) Standard: Unit + integration (>60% code coverage)  
C) Minimal: Unit tests only for critical logic  
D) Manual testing only / no automated tests required  

[Answer]: B 

---

#### Category F: Maintainability and Developer Experience

**Q16: Component Organization and Documentation**

How should frontend components be organized and documented for maintainability?

A) Strict structure: Stories folder, components folder, hooks folder, clear naming convention  
B) Flexible structure: Organized by feature/screen, light documentation  
C) Minimal structure: What works / no enforced standard  
D) Use established patterns from Next.js examples  

[Answer]: A 

---

**Q17: Error Handling and Logging**

Should the frontend implement detailed error logging (to browser console, external service) for debugging?

A) Comprehensive: Console logs + external error tracking (e.g., Sentry)  
B) Standard: Console logs + error boundaries, no external service  
C) Minimal: Errors caught and displayed to user, no logging  
D) Flexible / use best practices  

[Answer]: B 

---

#### Category G: Integration and Communication

**Q18: API Client Library**

For consuming REST APIs and managing SSE streams, what approach is preferred?

A) Fetch API (native, minimal dependencies)  
B) Axios (simpler than Fetch, auto-retries, interceptors)  
C) React Query / TanStack Query (HTTP caching, state sync, SSE handling)  
D) Flexible / use best practices  

[Answer]: C 

---

**Q19: SSE Client Strategy**

For SSE real-time streams, should we use:

A) Native Browser EventSource API (simple, no dependency)  
B) eventsource npm package (polyfill, broader browser support)  
C) Reactive library (rxjs, observable pattern for streams)  
D) Flexible / evaluate based on requirements  

[Answer]: A 

---

#### Category H: Accessibility and Usability

**Q20: Web Accessibility (A11y) Standards**

Should the frontend meet web accessibility standards?

A) WCAG 2.1 Level AA (standard, good accessibility)  
B) WCAG 2.1 Level A (basic, baseline)  
C) No specific standard / optional  
D) Beyond WCAG / enhanced accessibility required  

[Answer]: A 

---

**Q21: Mobile and Responsive Design**

What is the primary device target for customers?

A) Mobile-first (primary: smartphones, tablets; secondary: desktop)  
B) Responsive (mobile and desktop equally important)  
C) Desktop-first (mobile support secondary)  
D) Unknown / flexible  

[Answer]: A 

---

#### Category I: Compliance and Legal

**Q22: Analytics and Tracking**

Should the frontend include user behavior analytics or tracking?

A) Yes, full analytics (Google Analytics or Mixpanel integration)  
B) Basic analytics (page views, key events only)  
C) No tracking / privacy-first approach  
D) Unsure / no preference  

[Answer]: B 

---

**Q23: Internationalization (i18n)**

Should the UI support multiple languages?

A) Yes, full i18n support (Korean, English, others)  
B) English only, placeholder for i18n (future)  
C) Korean only, no i18n needed  
D) Flexible / out of scope  

[Answer]: C 

---

---

## Next Steps

1. **Please answer all 23 questions above** by filling in each `[Answer]:` field
2. Once all answers are received, AI will:
   - Analyze for consistency and ambiguities
   - Raise clarification questions if needed
   - Generate NFR Requirements document
   - Generate Tech Stack Decisions document
3. You will review and approve before proceeding to **NFR Design**

---

## Completion Criteria

✅ All 23 questions answered  
✅ No contradictions or ambiguities in answers  
✅ Tech stack choices finalized  
✅ NFR baselines established (perf, availability, security, scalability)  

