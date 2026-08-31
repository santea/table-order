# Unit 1: Customer Frontend - Functional Design Plan

## Unit Context

**Unit Name**: Customer Frontend (고객 웹 UI)  
**Technology**: Next.js + React + TypeScript  
**Responsibilities**:
- Menu browsing (category filtering, item details)
- Shopping cart management
- Order creation and submission
- Real-time order status tracking (via SSE)
- Session-based customer interaction

**Key Stories** (US-C-001 ~ US-C-016):
- C-001~004: Login (auto-login via table info)
- C-005~008: Menu browsing
- C-009~012: Cart management
- C-013~014: Order creation
- C-015~016: Order history & real-time status

---

## Functional Design Planning Questions

### Question 1: Menu Display Logic
How should menus be displayed and filtered?

A) Flat list with category filter dropdown (single selection)  
B) Tabbed interface with category tabs (quick navigation)  
C) Combined: Initial view shows all, filter via dropdown on demand  

[Answer]: _____

### Question 2: Cart State Management
When a customer modifies the cart (add/remove/quantity change), what's the expected behavior?

A) Update in real-time and sync to localStorage immediately  
B) Maintain cart in memory until explicitly saved (checkout button)  
C) Auto-save to localStorage after 2 seconds of inactivity  

[Answer]: _____

### Question 3: Order Validation Before Submission
What validation should occur when a customer attempts to create an order?

A) Client-side only: check cart not empty, items exist in current menu  
B) Server-side only: backend validates everything  
C) Both: client-side for UX feedback, server-side for security  

[Answer]: _____

### Question 4: SSE Reconnection Strategy
If the SSE connection to `/api/orders/:sessionId/stream` drops, how should the customer UI react?

A) Automatic silent reconnection with exponential backoff (1s, 2s, 4s)  
B) Show error message first, then retry manually  
C) Automatic reconnection but show brief "Reconnecting..." indicator  

[Answer]: _____

### Question 5: Order History Display
In the Order History screen, should customers see:

A) Only current active orders (pending/preparing)  
B) Current orders + completed orders from this session only  
C) Current orders + entire session history (all completed orders)  

[Answer]: _____

### Question 6: Cart Persistence Across Sessions
If a customer closes the browser and reopens the table URL later (same session), should:

A) Cart be empty (new session = new cart)  
B) Cart restored from localStorage  
C) Cart restored ONLY if session hasn't expired (within 16 hours)  

[Answer]: _____

### Question 7: Empty Cart Submission
What should happen if customer clicks "Order" with an empty cart?

A) Client-side validation prevents it (button disabled, error message)  
B) Allow submission, backend returns error, show error in UI  
C) Client-side blocks + redundant backend validation  

[Answer]: _____

### Question 8: Price Display & Total Calculation
Should the displayed prices and order total be:

A) Calculated on client-side from items × quantity  
B) Fetched fresh from backend at checkout time  
C) Calculated on client, but verified against backend response  

[Answer]: _____

### Question 9: Real-Time Menu Updates
If the admin updates menu items (price, availability) via the backend while a customer is browsing:

A) Menu list auto-refreshes on the customer UI  
B) Manual "Refresh Menu" button only  
C) No real-time update; refresh happens only after order creation  

[Answer]: _____

### Question 10: Session Expiry Handling
When a customer's 16-hour session is about to expire or has expired:

A) Detect on client-side, show warning, clear cart  
B) Detect on server-side (API returns 401), client shows error  
C) Both: client-side timer for warning, server-side 401 enforcement  

[Answer]: _____

### Question 11: Order Status Polling vs Streaming
For order status updates, should the UI:

A) Use SSE (Server-Sent Events) streaming only  
B) Poll via GET /api/orders/:sessionId every 3 seconds  
C) Hybrid: SSE primary, fallback to polling if SSE fails  

[Answer]: _____

### Question 12: Multiple Orders in One Session
Can a customer create multiple orders in a single session, or only one?

A) One order at a time (create → wait for completion → create next)  
B) Multiple concurrent orders (order-1 pending while creating order-2)  
C) Track based on backend response; client shows all active orders  

[Answer]: _____

### Question 13: UI State After Order Creation
After successfully creating an order, what should happen?

A) Show order confirmation screen for 5 seconds, then auto-reset to menu  
B) Show order confirmation, require customer to click "Continue Shopping"  
C) Show order confirmation + keep it visible until order status is "completed"  

[Answer]: _____

### Question 14: Error Recovery for Failed Orders
If order creation fails (backend error), should the UI:

A) Clear cart and show error message  
B) Keep cart and show error message  
C) Keep cart, show error, provide "Retry" button  

[Answer]: _____

### Question 15: Payment/Receipt Flow
(Out of scope for MVP?) Or should the customer UI display:

A) Order total but NO payment (assume QR code/cash at table)  
B) Order total + placeholder for payment method  
C) Full payment flow (Credit card, etc.)  

[Answer]: _____

---

## Generation Checklist (after Q&A)

- [ ] All 15 questions answered
- [ ] Clarification questions resolved (if any)
- [ ] Plan approved by user
- [ ] Proceed to create functional design artifacts:
  - [ ] business-logic-model.md
  - [ ] business-rules.md
  - [ ] domain-entities.md
  - [ ] frontend-components.md
  - [ ] api-integration.md
  - [ ] state-management.md

---

## Next Steps

1. **User answers all 15 planning questions**
2. **AI reviews answers for ambiguities; asks clarifications if needed**
3. **User approves plan**
4. **AI generates 6 functional design artifacts**
5. **Present completion message with 2-option format**

