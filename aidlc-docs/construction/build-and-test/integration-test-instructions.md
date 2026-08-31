# Integration Test Instructions - Unit 1: Customer Frontend

**Unit**: Customer Frontend (Next.js)  
**Focus**: Component interactions, API integration, state synchronization  
**Date**: 2026-08-31

---

## Overview

Integration tests verify that multiple components work together correctly and that the frontend properly integrates with backend APIs.

---

## Test Scenarios

### Scenario 1: Session Initialization → Menu Display

**Description**: User initializes session and views menu

**Setup**:
1. Backend API running on `http://localhost:3001`
2. Frontend running on `http://localhost:3000`
3. Mock menu data available at `/api/menus`

**Test Steps**:

```bash
# 1. Navigate to init page
curl http://localhost:3000/init

# 2. Submit session form
# - Enter store ID: "store-1"
# - Enter table ID: "table-1"
# - Click "Start Ordering"

# 3. Verify redirect to /menu
# Expected: SessionContext updated with sessionId

# 4. Verify menu loads
# Expected: MenuScreen displays menu items
```

**Expected Results**:
- ✓ SessionContext contains valid sessionId
- ✓ Menu items displayed from API
- ✓ localStorage persists session
- ✓ Network request to `/api/menus` succeeded

---

### Scenario 2: Menu Item → Cart Addition

**Description**: User adds item from menu to cart

**Test Steps**:

```bash
# 1. On Menu page, click "Add to Cart" on menu item
# Expected: CartContext updated

# 2. Verify item appears in cart
# Expected: CartScreen shows item with quantity/price

# 3. Verify localStorage updated
# Expected: localStorage.getItem('cart-state') contains item

# 4. Navigate away and return
# Expected: Cart persists (recovered from localStorage)
```

**Expected Results**:
- ✓ Item added to CartContext.state.items
- ✓ Item visible in CartScreen
- ✓ localStorage synchronized
- ✓ Cart persists across page navigation

---

### Scenario 3: Cart → Order Submission

**Description**: User completes order from cart

**Test Steps**:

```bash
# 1. On Cart page, click "Place Order"
# Expected: Confirmation modal appears

# 2. Click "Confirm" in modal
# Expected: Order submission API call made

# 3. Monitor network tab
# Expected: POST /api/orders with cart items

# 4. Verify successful response
# Expected: Order created, order ID returned

# 5. Verify redirect to history
# Expected: Redirected to /history after success
```

**Expected Results**:
- ✓ API call made with correct payload
- ✓ Order created successfully
- ✓ Cart cleared after order
- ✓ Notification shown to user
- ✓ Redirect to order history

---

### Scenario 4: Real-Time Order Tracking

**Description**: User sees real-time order status updates via SSE

**Test Steps**:

```bash
# 1. Place an order (from Scenario 3)
# Expected: Order visible in history with "pending" status

# 2. Simulate backend updating order status
# (Use backend test tool or manual update)
# Expected: SSE event sent: { type: 'order-status', orderId: '...', status: 'confirmed' }

# 3. Verify frontend updates
# Expected: Order status in UI changes to "confirmed" automatically

# 4. Verify without page reload
# Expected: UI updated via SSE, no manual refresh needed
```

**Expected Results**:
- ✓ SSE connection established
- ✓ Order status updates received
- ✓ UI updated in real-time
- ✓ No page refresh required

---

### Scenario 5: Network Failure Recovery

**Description**: Frontend handles network disconnection and recovery

**Test Steps**:

```bash
# 1. Open DevTools Network tab
# 2. On Cart page, click "Place Order"
# 3. Throttle network: DevTools → Network → Slow 3G
# 4. During submission, simulate offline:
#    DevTools → Network → Offline

# 5. Verify behavior
# Expected: Order submission queued locally
# Expected: Notification shows "retrying..."

# 6. Restore network connection
# Expected: Order automatically retried
# Expected: Notification shows "Order created successfully"
```

**Expected Results**:
- ✓ Order queued to localStorage
- ✓ User notified of queue
- ✓ Auto-retry on reconnection
- ✓ Order eventually succeeds

---

## Setup Integration Test Environment

### Start Backend Services

```bash
# Terminal 1: Start backend server
cd apps/backend
npm install
npm run dev
# Expected: Server running on http://localhost:3001

# Verify API is responsive
curl http://localhost:3001/api/menus?storeId=store-1
# Expected: Menu items returned
```

### Start Frontend

```bash
# Terminal 2: Start frontend
cd apps/customer-frontend
npm install
npm run dev
# Expected: Frontend on http://localhost:3000
```

### Configure Test Data

```bash
# Terminal 3: Seed test data
cd apps/backend
npm run seed
# Expected: Test stores, menus, and tables created
```

---

## Manual Integration Testing

### Test Case: Complete User Journey

```bash
# 1. Session Initialization
curl -X POST http://localhost:3001/api/session/init \
  -H "Content-Type: application/json" \
  -d '{"storeId":"store-1","tableId":"table-1"}'
# Save returned sessionId

# 2. Fetch Menu
SESSION_ID="<returned-id>"
curl "http://localhost:3001/api/menus?storeId=store-1"

# 3. Create Order
curl -X POST http://localhost:3001/api/orders \
  -H "Content-Type: application/json" \
  -H "X-Session-ID: $SESSION_ID" \
  -d '{
    "sessionId":"'$SESSION_ID'",
    "tableId":"table-1",
    "items":[{"menuId":"menu-1","name":"Burger","quantity":2,"unitPrice":10,"subtotal":20}],
    "total":20
  }'

# 4. Verify Order Created
curl "http://localhost:3001/api/orders?sessionId=$SESSION_ID"
```

---

## Automated Integration Testing

### Playwright Example (Future)

```typescript
import { test, expect } from '@playwright/test'

test.describe('Customer Frontend Integration', () => {
  test('complete order workflow', async ({ page }) => {
    // Navigate to init
    await page.goto('http://localhost:3000/init')
    
    // Submit session form
    await page.fill('[data-testid="store-id-input"]', 'store-1')
    await page.fill('[data-testid="table-id-input"]', 'table-1')
    await page.click('[data-testid="init-submit"]')
    
    // Wait for menu to load
    await page.waitForNavigation()
    await page.waitForSelector('[data-testid^="menu-item-"]')
    
    // Add item to cart
    await page.click('[data-testid="menu-item-1"] button')
    await page.goto('http://localhost:3000/cart')
    
    // Verify cart
    await expect(page.locator('[data-testid="cart-item-1"]')).toBeVisible()
    
    // Submit order
    await page.click('[data-testid="confirm-order-btn"]')
    await page.click('[data-testid="confirm-modal-submit"]')
    
    // Verify success
    await page.waitForNavigation()
    expect(page.url()).toContain('/history')
  })
})
```

---

## Cleanup

### Stop Services

```bash
# Stop frontend (Ctrl+C in Terminal 2)
# Stop backend (Ctrl+C in Terminal 1)

# Clean test data
cd apps/backend
npm run cleanup
```

---

## Success Criteria

✅ All scenarios pass  
✅ Session initialization works  
✅ Menu displays correctly  
✅ Cart operations functional  
✅ Order creation successful  
✅ Real-time SSE updates work  
✅ Network recovery functional  
✅ No console errors  

---

## Troubleshooting

### Issue: "Cannot connect to backend"

**Solution**:
```bash
# Verify backend is running
curl http://localhost:3001/health

# Check firewall/port conflicts
lsof -i :3001
```

### Issue: CORS Errors

**Solution**:
```bash
# Backend needs CORS enabled
# Check backend configuration allows http://localhost:3000
```

### Issue: SSE not connecting

**Solution**:
```bash
# Verify EventSource URL correct in .env.local
NEXT_PUBLIC_SSE_BASE_URL=http://localhost:3001

# Check backend SSE endpoint exists
curl http://localhost:3001/api/stream/customer-stream
```

