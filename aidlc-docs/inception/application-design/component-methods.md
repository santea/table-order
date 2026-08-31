# Component Methods & Interfaces

## 프론트엔드 컴포넌트 메서드

### Customer Web UI
```typescript
// Authentication & Session
function initializeSession(): Promise<{ storeId, tableId, sessionId }>
function validateSession(): Promise<boolean>
function logout(): void

// Menu Management
function getMenusByCategory(category: string): Promise<Menu[]>
function getAllCategories(): Promise<string[]>

// Cart Management
function addToCart(menuId: string, quantity: number): void
function removeFromCart(menuId: string): void
function updateCartQuantity(menuId: string, quantity: number): void
function clearCart(): void
function getCartTotal(): number

// Order Management
function createOrder(cartItems: CartItem[]): Promise<{ orderId, message }>
function getSessionOrders(): Promise<Order[]>
function subscribeToOrderUpdates(sessionId: string): Observable<OrderStatusUpdate>

// Storage
function saveCartToLocalStorage(cart: Cart): void
function loadCartFromLocalStorage(): Cart | null
function saveSessionToLocalStorage(session: Session): void
function loadSessionFromLocalStorage(): Session | null
```

### Admin Web UI
```typescript
// Authentication
function adminLogin(storeId: string, username: string, password: string): Promise<{ token: string }>
function verifyAdminToken(token: string): Promise<boolean>
function adminLogout(): void

// Dashboard
function subscribeToOrderStream(storeId: string): Observable<OrderUpdate>
function getAllTableOrders(storeId: string): Promise<TableOrder[]>
function getTableOrderDetails(tableId: string): Promise<TableOrderDetail>

// Order Management
function updateOrderStatus(orderId: string, status: OrderStatus): Promise<void>
function deleteOrder(orderId: string): Promise<void>

// Table Management
function setupTable(tableNumber: number, password: string): Promise<{ sessionId }>
function completeTableSession(tableId: string): Promise<void>
function getTableHistory(tableId: string, dateRange?: DateRange): Promise<HistoricalOrder[]>

// Menu Management
function getMenus(category?: string): Promise<Menu[]>
function createMenu(menuData: MenuData): Promise<{ menuId }>
function updateMenu(menuId: string, menuData: MenuData): Promise<void>
function deleteMenu(menuId: string): Promise<void>
function reorderMenus(menuOrders: MenuOrder[]): Promise<void>

// Storage (JWT)
function saveTokenToLocalStorage(token: string): void
function getTokenFromLocalStorage(): string | null
function clearTokenFromLocalStorage(): void
```

---

## 백엔드 서비스 메서드 (상세)

### AuthService
```typescript
// JWT 토큰 관리
async function authenticate(
  storeId: string,
  username: string,
  password: string
): Promise<{ token: string, expiresIn: number }>

function generateToken(adminId: string): string

function verifyToken(token: string): { adminId: string, storeId: string } | null

function hashPassword(password: string): Promise<string>

async function verifyPassword(
  hashedPassword: string,
  inputPassword: string
): Promise<boolean>

// 로그인 시도 제한
function recordLoginAttempt(storeId: string, username: string): void
function isLockedOut(storeId: string, username: string): boolean
```

---

### SessionService
```typescript
// 세션 생성 & 관리
async function createSession(
  storeId: string,
  tableId: string
): Promise<{ sessionId: string, expiresAt: Date }>

async function endSession(sessionId: string): Promise<void>

function validateSession(sessionId: string): boolean

async function getSessionOrders(
  sessionId: string
): Promise<Order[]>

function isSessionExpired(sessionId: string): boolean

async function refreshSessionIfNeeded(sessionId: string): Promise<boolean>
```

---

### OrderService
```typescript
// 주문 생성 & 관리
async function createOrder(
  sessionId: string,
  items: OrderItem[]
): Promise<{ orderId: string, total: number }>

async function updateOrderStatus(
  orderId: string,
  status: 'pending' | 'preparing' | 'completed'
): Promise<void>

async function deleteOrder(orderId: string): Promise<void>

// 비즈니스 로직
function calculateTotal(items: OrderItem[]): number
// Property: ∀(items) → total = SUM(item.price × item.quantity) [PBT 검증]

async function getOrdersBySession(sessionId: string): Promise<Order[]>

async function getTableCurrentOrders(tableId: string): Promise<Order[]>

// 세션 처리
async function moveOrdersToHistory(sessionId: string): Promise<void>

// 주문 데이터 조회
async function getOrderById(orderId: string): Promise<Order>

async function getOrdersByTableId(tableId: string): Promise<Order[]>
```

---

### MenuService
```typescript
// CRUD
async function getMenusByStoreId(storeId: string): Promise<Menu[]>

async function getMenusByCategory(
  storeId: string,
  category: string
): Promise<Menu[]>

async function createMenu(
  storeId: string,
  menuData: MenuData
): Promise<{ menuId: string }>

async function updateMenu(
  menuId: string,
  menuData: MenuData
): Promise<void>

async function deleteMenu(menuId: string): Promise<void>

// 메뉴 순서
async function reorderMenus(
  storeId: string,
  menuOrders: { menuId: string, displayOrder: number }[]
): Promise<void>

// 검증
function validateMenuData(menuData: MenuData): { valid: boolean, errors: string[] }

// 메뉴 데이터 조회
async function getMenuById(menuId: string): Promise<Menu>
```

---

### TableService
```typescript
// 테이블 관리
async function setupTable(
  storeId: string,
  tableNumber: number,
  password: string
): Promise<{ tableId: string, sessionId: string }>

async function completeTableSession(tableId: string): Promise<void>

async function getTableStatus(tableId: string): Promise<TableStatus>

// 과거 내역
async function getTableOrderHistory(
  tableId: string,
  dateRange?: { start: Date, end: Date }
): Promise<HistoricalOrder[]>

async function getTableCurrentTotal(tableId: string): Promise<number>

// 테이블 조회
async function getTableById(tableId: string): Promise<Table>

async function getAllTablesByStoreId(storeId: string): Promise<Table[]>
```

---

### RealtimeService
```typescript
// SSE 연결 관리
function addSubscriber(
  sessionId: string,
  response: Response
): void

function removeSubscriber(sessionId: string): void

function broadcastToSession(
  sessionId: string,
  event: SSEEvent
): void

function broadcastToStore(
  storeId: string,
  event: SSEEvent
): void

// 이벤트 타입
interface SSEEvent {
  type: 'order-created' | 'status-changed' | 'order-deleted' | 'menu-updated'
  data: any
  timestamp: Date
}

// 재연결 관리
function setupSSEReconnection(sessionId: string, maxRetries: number): void

function closeAllConnections(): void
```

---

## Repository 메서드 (SQLite 접근)

### UserRepository
```typescript
async function findByUsernameAndStore(
  username: string,
  storeId: string
): Promise<Admin | null>

async function verifyPassword(
  storedHash: string,
  inputPassword: string
): Promise<boolean>
```

---

### SessionRepository
```typescript
async function create(sessionData: SessionData): Promise<Session>

async function findById(sessionId: string): Promise<Session | null>

async function update(sessionId: string, data: Partial<Session>): Promise<void>

async function delete(sessionId: string): Promise<void>

async function findActiveByTableId(tableId: string): Promise<Session | null>

async function findExpiredSessions(): Promise<Session[]>
```

---

### OrderRepository
```typescript
async function create(orderData: OrderData): Promise<Order>

async function findById(orderId: string): Promise<Order | null>

async function findBySessionId(sessionId: string): Promise<Order[]>

async function update(orderId: string, data: Partial<Order>): Promise<void>

async function delete(orderId: string): Promise<void>

async function findByTableId(tableId: string): Promise<Order[]>

async function moveToHistory(
  orderId: string,
  completedAt: Date
): Promise<void>
```

---

### MenuRepository
```typescript
async function findByStoreId(storeId: string): Promise<Menu[]>

async function findByCategory(
  storeId: string,
  category: string
): Promise<Menu[]>

async function create(menuData: MenuData): Promise<Menu>

async function update(menuId: string, data: Partial<Menu>): Promise<void>

async function delete(menuId: string): Promise<void>

async function updateDisplayOrder(
  menuId: string,
  displayOrder: number
): Promise<void>
```

---

### TableRepository
```typescript
async function create(tableData: TableData): Promise<Table>

async function findById(tableId: string): Promise<Table | null>

async function update(tableId: string, data: Partial<Table>): Promise<void>

async function findAllByStoreId(storeId: string): Promise<Table[]>

async function updateTotalAmount(
  tableId: string,
  totalAmount: number
): Promise<void>

async function resetTableState(tableId: string): Promise<void>
```

---

## 주요 데이터 타입

```typescript
// Session & Auth
interface Session {
  sessionId: string
  tableId: string
  storeId: string
  createdAt: Date
  expiresAt: Date
}

interface Admin {
  adminId: string
  storeId: string
  username: string
  passwordHash: string
  createdAt: Date
}

// Order
interface Order {
  orderId: string
  sessionId: string
  tableId: string
  storeId: string
  items: OrderItem[]
  totalAmount: number
  status: 'pending' | 'preparing' | 'completed'
  createdAt: Date
  updatedAt: Date
}

interface OrderItem {
  menuId: string
  menuName: string
  quantity: number
  unitPrice: number
  subtotal: number
}

// Menu
interface Menu {
  menuId: string
  storeId: string
  name: string
  price: number
  description: string
  imageUrl: string
  category: string
  displayOrder: number
  createdAt: Date
}

// Table
interface Table {
  tableId: string
  storeId: string
  tableNumber: number
  passwordHash: string
  currentSessionId: string | null
  currentTotalAmount: number
  createdAt: Date
}
```

---

## 메서드 명명 규칙

- **조회**: `get*()`, `find*()`
- **생성**: `create*()`
- **수정**: `update*()`
- **삭제**: `delete*()`
- **검증**: `validate*()`, `verify*()`
- **계산**: `calculate*()`
- **이동/전환**: `move*()`, `convert*()`
- **상태 관리**: `add*()`, `remove*()`

---

## 주요 특징

✅ **Type-safe**: 모든 메서드에 명시적 타입  
✅ **비동기**: async/await 기반  
✅ **오류 처리**: 모든 메서드에 예외 처리 필요  
✅ **로깅**: 모든 작업 로깅  
✅ **검증**: 입력 검증 (서비스 계층에서)  
✅ **트랜잭션**: 데이터 무결성 보장 필요
