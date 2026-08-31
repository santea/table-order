# Unit 1: 고객 프론트엔드 - 도메인 엔티티

## 개요

고객 프론트엔드에서 다루는 핵심 도메인 엔티티를 정의합니다. 이들은 Integration Contract의 공유 데이터 모델을 기반으로 합니다.

---

## 1. 엔티티 구조

### 1.1 Menu (메뉴)

```typescript
interface Menu {
  menuId: string              // UUID
  storeId: string             // FK to Store
  name: string                // 메뉴명 (예: "떡볶이")
  price: number               // 정수 (예: 5000)
  description: string         // 설명 (예: "매운 맛")
  imageUrl: string            // 이미지 URL
  category: string            // 카테고리 (예: "분식")
  displayOrder: number        // 노출 순서 (0부터 시작)
  createdAt: string           // ISO 8601
}
```

**고객 UI에서의 역할**:
- 초기 로드: GET /api/menus 에서 조회
- 표시: 평면 목록으로 렌더링
- 필터링: 클라이언트 측 카테고리 필터링
- 업데이트: SSE 이벤트로 변경 감지

**필터링 로직**:
```typescript
// 초기 상태: 전체 메뉴 표시
const filteredMenus = menus; // displayOrder로 정렬됨

// 카테고리 선택
const filteredMenus = menus.filter(m => m.category === selectedCategory);
```

---

### 1.2 CartItem (장바구니 항목)

```typescript
interface CartItem {
  menuId: string              // FK to Menu (고유성 보장)
  menuName: string            // 메뉴명 (스냅샷)
  unitPrice: number           // 단가 (스냅샷)
  quantity: number            // 수량 (1~99)
  subtotal: number            // 소계 (unitPrice × quantity)
  addedAt: number             // 추가 시간 (Unix timestamp, 정렬용)
}
```

**계산 로직**:
```typescript
// 장바구니 항목 추가/수정
const cartItem = {
  menuId: menu.menuId,
  menuName: menu.name,
  unitPrice: menu.price,
  quantity: newQuantity,        // 사용자 입력
  subtotal: menu.price * newQuantity,
  addedAt: Date.now()
};

// 총액 계산
const totalAmount = cart.reduce((sum, item) => sum + item.subtotal, 0);
```

**저장소**:
- 메모리: Context API (React Context)
- 영구: localStorage (key: "cart_{sessionId}")

**lifecycle**:
```
생성: 고객이 메뉴 추가 시
수정: 수량 변경 시
삭제: 제거 버튼 클릭 시
초기화: 주문 생성 성공 시 또는 세션 만료 시
```

---

### 1.3 Order (주문)

```typescript
interface Order {
  orderId: string              // 주문 ID
  sessionId: string            // FK to TableSession
  tableId: string              // FK to Table
  storeId: string              // FK to Store
  items: OrderItem[]           // 주문 항목 배열
  totalAmount: number          // 총액
  status: OrderStatus          // 'pending' | 'preparing' | 'completed'
  createdAt: string            // ISO 8601
  updatedAt: string            // ISO 8601
}

type OrderStatus = 'pending' | 'preparing' | 'completed'
```

**고객 UI에서의 역할**:
- 생성: POST /api/orders로 생성
- 조회: GET /api/orders/:sessionId로 목록 조회
- 추적: SSE로 상태 변경 실시간 추적

**표시 규칙**:
```typescript
// 표시할 주문
const activeOrders = orders.filter(o => 
  o.status === 'pending' || o.status === 'preparing'
);

// 숨김 (완료된 주문)
const completedOrders = orders.filter(o => 
  o.status === 'completed'
);
```

**상태 전환**:
```
pending (사용자가 생성)
  ↓
pending → preparing (SSE 이벤트)
  ↓
preparing → completed (SSE 이벤트)
```

---

### 1.4 OrderItem (주문 항목)

```typescript
interface OrderItem {
  menuId: string              // FK to Menu
  menuName: string            // 메뉴명 (스냅샷)
  quantity: number            // 수량 (1~99)
  unitPrice: number           // 단가 (스냅샷)
  subtotal: number            // 소계 (unitPrice × quantity)
}
```

**고객 UI에서의 역할**:
- 주문 상세 보기: 주문 내 항목 목록
- 주문 확인 화면: 항목별 가격 표시
- 주문 이력: 완료된 주문의 항목 조회

**표시 로직**:
```typescript
// 주문 상세
order.items.map(item => (
  <div>
    {item.menuName} × {item.quantity} = {item.subtotal}원
  </div>
))
```

---

### 1.5 TableSession (테이블 세션)

```typescript
interface TableSession {
  sessionId: string           // UUID (고객이 보유)
  tableId: string             // FK to Table
  storeId: string             // FK to Store
  createdAt: string           // ISO 8601
  expiresAt: string           // ISO 8601 (생성 + 16시간)
}
```

**고객 UI에서의 역할**:
- 저장: localStorage에 저장
- 검증: API 호출 시 파라미터로 전달
- 추적: 만료 시간 계산 (경고용)

**lifecycle**:
```typescript
// 세션 생성/복구
const session = localStorage.getItem('session_' + storeId);
if (!session) {
  // 새로 생성 (자동 인증 또는 서버에서 받음)
  const newSession = await fetchSession();
  localStorage.setItem('session_' + storeId, JSON.stringify(newSession));
}

// 만료 확인
const now = Date.now();
const expiresAt = new Date(session.expiresAt).getTime();
if (now >= expiresAt) {
  // 만료됨
  clearSession();
}

// 경고 (만료 10분 전)
const warningTime = expiresAt - 10 * 60 * 1000;
if (now >= warningTime && !warned) {
  showWarningModal();
}
```

---

## 2. 엔티티 관계

```
TableSession (1개)
  ↓
  ├─ Menu 목록 (N개) → CartItem
  │   ↓
  │   └─ CartItem (N개)
  │       ↓
  │       └─ Order 생성
  │
  └─ Order (N개)
      ↓
      └─ OrderItem (N개)
```

**데이터 흐름**:
```
1. 고객 진입 → sessionId 복구
2. GET /api/menus → Menu 목록 조회
3. 고객이 Menu 선택 → CartItem 추가
4. POST /api/orders (CartItem 기반) → Order 생성
5. GET /api/orders/:sessionId → Order 목록 조회
6. SSE /api/orders/:sessionId/stream → Order 상태 변경
```

---

## 3. 상태 관리 흐름

```typescript
// Context API 구조
interface CustomerUIState {
  // 세션
  sessionId: string;
  expiresAt: Date;
  sessionWarned: boolean;

  // 메뉴
  menus: Menu[];
  selectedCategory: string; // 필터 선택
  menusLoading: boolean;
  menusError: string | null;

  // 장바구니
  cartItems: CartItem[];
  cartTotal: number;

  // 주문
  activeOrders: Order[];
  ordersLoading: boolean;
  ordersError: string | null;

  // 현재 진행 상태
  currentScreen: 'menu' | 'cart' | 'order-confirm' | 'order-tracking';
  sseConnected: boolean;
}

// Actions
type CustomerUIAction = 
  | { type: 'SET_SESSION'; payload: TableSession }
  | { type: 'SET_MENUS'; payload: Menu[] }
  | { type: 'FILTER_MENUS'; payload: string }
  | { type: 'ADD_TO_CART'; payload: CartItem }
  | { type: 'REMOVE_FROM_CART'; payload: string } // menuId
  | { type: 'UPDATE_CART_ITEM'; payload: { menuId: string; quantity: number } }
  | { type: 'CLEAR_CART'; payload: undefined }
  | { type: 'SET_ORDERS'; payload: Order[] }
  | { type: 'UPDATE_ORDER_STATUS'; payload: { orderId: string; status: OrderStatus } }
  | { type: 'SHOW_ORDER_CONFIRM'; payload: Order }
  | { type: 'SCREEN_CHANGE'; payload: CustomerUIState['currentScreen'] }
  | { type: 'SSE_CONNECTED'; payload: boolean }
  | { type: 'SHOW_SESSION_WARNING'; payload: undefined }
  | { type: 'CLEAR_SESSION'; payload: undefined };
```

---

## 4. 검증 규칙 (엔티티별)

### Menu 검증
```typescript
validateMenu(menu: Menu): boolean {
  return (
    typeof menu.menuId === 'string' && menu.menuId.length > 0 &&
    typeof menu.storeId === 'string' && menu.storeId.length > 0 &&
    typeof menu.name === 'string' && menu.name.length > 0 &&
    typeof menu.price === 'number' && menu.price >= 0 && menu.price <= 999999 &&
    typeof menu.category === 'string' &&
    typeof menu.displayOrder === 'number' &&
    new Date(menu.createdAt) instanceof Date
  );
}
```

### CartItem 검증
```typescript
validateCartItem(item: CartItem): boolean {
  return (
    typeof item.menuId === 'string' && item.menuId.length > 0 &&
    typeof item.quantity === 'number' && item.quantity >= 1 && item.quantity <= 99 &&
    typeof item.unitPrice === 'number' && item.unitPrice >= 0 &&
    item.subtotal === item.unitPrice * item.quantity
  );
}

// 장바구니 검증
validateCart(cart: CartItem[]): boolean {
  return (
    Array.isArray(cart) &&
    cart.length > 0 &&
    cart.every(item => validateCartItem(item))
  );
}
```

### Order 검증
```typescript
validateOrder(order: Order): boolean {
  return (
    typeof order.orderId === 'string' && order.orderId.length > 0 &&
    typeof order.sessionId === 'string' && order.sessionId.length > 0 &&
    typeof order.status === 'string' && 
    ['pending', 'preparing', 'completed'].includes(order.status) &&
    typeof order.totalAmount === 'number' && order.totalAmount >= 0 &&
    Array.isArray(order.items) &&
    order.items.every(item => validateOrderItem(item))
  );
}
```

---

## 5. 엔티티 변환

### Menu → CartItem
```typescript
menuToCartItem(menu: Menu, quantity: number): CartItem {
  return {
    menuId: menu.menuId,
    menuName: menu.name,
    unitPrice: menu.price,
    quantity: quantity,
    subtotal: menu.price * quantity,
    addedAt: Date.now()
  };
}
```

### Cart → Order Request
```typescript
cartToOrderRequest(cart: CartItem[], sessionId: string): OrderCreateRequest {
  return {
    sessionId: sessionId,
    items: cart.map(item => ({
      menuId: item.menuId,
      quantity: item.quantity
    }))
  };
}
```

### Order Response → Order Entity
```typescript
responseToOrder(response: any): Order {
  return {
    orderId: response.orderId,
    sessionId: response.sessionId,
    tableId: response.tableId,
    storeId: response.storeId,
    items: response.items,
    totalAmount: response.totalAmount,
    status: response.status,
    createdAt: response.createdAt,
    updatedAt: response.updatedAt
  };
}
```

---

## 6. 엔티티별 주요 시나리오

| 엔티티 | 시나리오 | 동작 |
|--------|---------|------|
| Menu | 관리자가 가격 변경 | SSE 이벤트 감지, 메뉴 목록 새로고침 |
| CartItem | 고객이 수량 변경 | 즉시 Context + localStorage 업데이트 |
| CartItem | 고객이 항목 제거 | Context + localStorage에서 삭제 |
| Order | 주문 생성 | POST → Order 객체 생성, 상태 pending |
| Order | 관리자가 준비 시작 | SSE 상태변경 이벤트, pending→preparing |
| Order | 준비 완료 | SSE 상태변경 이벤트, preparing→completed |
| TableSession | 세션 만료 임박 | 클라이언트 타이머 경고 표시 |
| TableSession | 세션 만료 | API 401, 모든 상태 초기화 |

