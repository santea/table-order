# Unit 1: 고객 프론트엔드 - API 통합 가이드

## 개요

고객 프론트엔드가 호출하는 모든 REST API 및 SSE 엔드포인트 정의.

---

## 1. REST API 엔드포인트

### 1.1 메뉴 조회

#### GET /api/menus

**목적**: 매장의 모든 메뉴 조회

**호출 시점**: 
- 페이지 진입 시 (1회)
- 메뉴 새로고침 필요 시

**Request**:
```
GET /api/menus?storeId=store-123&category=all
Headers: Content-Type: application/json
```

**Query Parameters**:
```
storeId: string (필수) - 매장 ID (localStorage에서 가져옴)
category: string (선택) - 카테고리 필터
  - "all": 모든 메뉴 (기본값)
  - "분식", "음료", 등: 특정 카테고리
```

**Response (200)**:
```json
{
  "menus": [
    {
      "menuId": "menu-1",
      "storeId": "store-123",
      "name": "떡볶이",
      "price": 5000,
      "description": "매운 맛",
      "imageUrl": "https://...",
      "category": "분식",
      "displayOrder": 0,
      "createdAt": "2026-08-31T10:00:00Z"
    },
    ...
  ]
}
```

**에러 응답**:
```json
// 400: 잘못된 storeId
{
  "error": "Invalid storeId",
  "code": "INVALID_STOREID"
}

// 500: 서버 오류
{
  "error": "Internal server error",
  "code": "INTERNAL_SERVER_ERROR"
}
```

**클라이언트 구현**:
```typescript
async function fetchMenus(storeId: string, category: string = 'all') {
  try {
    const response = await fetch(
      `/api/menus?storeId=${storeId}&category=${category}`,
      { headers: { 'Content-Type': 'application/json' } }
    );

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to fetch menus');
    }

    const data = await response.json();
    return data.menus;
  } catch (error) {
    console.error('Menu fetch error:', error);
    throw error;
  }
}

// 사용
const menus = await fetchMenus('store-123');
dispatch({ type: 'SET_MENUS', payload: menus });
```

---

### 1.2 주문 생성

#### POST /api/orders

**목적**: 새 주문 생성

**호출 시점**: 
- 고객이 "주문하기" 클릭 시

**Request**:
```
POST /api/orders
Headers: Content-Type: application/json
```

**Request Body**:
```json
{
  "sessionId": "session-789",
  "items": [
    {
      "menuId": "menu-1",
      "quantity": 2
    },
    {
      "menuId": "menu-5",
      "quantity": 1
    }
  ]
}
```

**검증 (클라이언트)**:
```typescript
function validateOrderRequest(sessionId: string, items: OrderItem[]): boolean {
  // 1. sessionId 검증
  if (!sessionId || typeof sessionId !== 'string') return false;

  // 2. items 배열 검증
  if (!Array.isArray(items) || items.length === 0) return false;

  // 3. 각 항목 검증
  for (const item of items) {
    if (!item.menuId || typeof item.menuId !== 'string') return false;
    if (typeof item.quantity !== 'number' || item.quantity < 1 || item.quantity > 99) return false;
  }

  return true;
}

// 사용 전 반드시 검증
if (!validateOrderRequest(sessionId, cartItems)) {
  showError('주문 데이터가 유효하지 않습니다');
  return;
}
```

**Response (201)**:
```json
{
  "orderId": "order-100",
  "tableId": "table-5",
  "sessionId": "session-789",
  "storeId": "store-123",
  "items": [
    {
      "menuId": "menu-1",
      "menuName": "떡볶이",
      "quantity": 2,
      "unitPrice": 5000,
      "subtotal": 10000
    },
    {
      "menuId": "menu-5",
      "menuName": "김밥",
      "quantity": 1,
      "unitPrice": 4000,
      "subtotal": 4000
    }
  ],
  "totalAmount": 14000,
  "status": "pending",
  "createdAt": "2026-08-31T12:30:00Z",
  "updatedAt": "2026-08-31T12:30:00Z"
}
```

**에러 응답**:
```json
// 400: 검증 실패
{
  "error": "Invalid request",
  "code": "INVALID_REQUEST",
  "details": { "field": "items", "message": "At least one item required" }
}

// 401: 세션 만료
{
  "error": "Session expired",
  "code": "SESSION_EXPIRED"
}

// 404: 메뉴 없음
{
  "error": "Menu not found",
  "code": "MENU_NOT_FOUND",
  "details": { "menuId": "menu-999" }
}

// 500: 서버 오류
{
  "error": "Failed to create order",
  "code": "INTERNAL_SERVER_ERROR"
}
```

**클라이언트 구현**:
```typescript
async function createOrder(sessionId: string, items: OrderItem[]) {
  try {
    // 클라이언트 검증
    if (!validateOrderRequest(sessionId, items)) {
      throw new Error('Invalid order data');
    }

    const response = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId, items })
    });

    if (response.status === 201) {
      const order = await response.json();
      return order;
    } else {
      const error = await response.json();
      throw new Error(error.error || 'Order creation failed');
    }
  } catch (error) {
    console.error('Order creation error:', error);
    throw error;
  }
}

// 사용
try {
  const order = await createOrder(sessionId, cartItems);
  dispatch({ type: 'SHOW_ORDER_CONFIRM', payload: order });
} catch (error) {
  showError(error.message);
  // 실패 시 장바구니 비우기
  dispatch({ type: 'CLEAR_CART' });
}
```

---

### 1.3 주문 목록 조회

#### GET /api/orders/:sessionId

**목적**: 세션의 현재 주문 목록 조회

**호출 시점**:
- 주문 추적 화면 진입 시

**Request**:
```
GET /api/orders/session-789
Headers: Content-Type: application/json
```

**Path Parameters**:
```
sessionId: string (필수) - 테이블 세션 ID
```

**Response (200)**:
```json
{
  "orders": [
    {
      "orderId": "order-100",
      "tableId": "table-5",
      "sessionId": "session-789",
      "storeId": "store-123",
      "items": [
        {
          "menuId": "menu-1",
          "menuName": "떡볶이",
          "quantity": 2,
          "unitPrice": 5000,
          "subtotal": 10000
        }
      ],
      "totalAmount": 10000,
      "status": "pending",
      "createdAt": "2026-08-31T12:30:00Z",
      "updatedAt": "2026-08-31T12:30:00Z"
    }
  ]
}
```

**에러 응답**:
```json
// 401: 세션 만료
{
  "error": "Session expired",
  "code": "SESSION_EXPIRED"
}

// 404: 세션 없음
{
  "error": "Session not found",
  "code": "SESSION_NOT_FOUND"
}
```

**클라이언트 구현**:
```typescript
async function fetchOrders(sessionId: string) {
  try {
    const response = await fetch(`/api/orders/${sessionId}`, {
      headers: { 'Content-Type': 'application/json' }
    });

    if (response.status === 401) {
      throw new Error('SESSION_EXPIRED');
    }

    if (!response.ok) {
      throw new Error('Failed to fetch orders');
    }

    const data = await response.json();
    return data.orders;
  } catch (error) {
    console.error('Order fetch error:', error);
    throw error;
  }
}

// 사용
useEffect(() => {
  if (currentScreen === 'order-tracking') {
    fetchOrders(sessionId)
      .then(orders => dispatch({ type: 'SET_ORDERS', payload: orders }))
      .catch(error => {
        if (error.message === 'SESSION_EXPIRED') {
          dispatch({ type: 'CLEAR_SESSION' });
        }
      });
  }
}, [currentScreen, sessionId]);
```

---

## 2. SSE (Server-Sent Events) 스트림

### 2.1 고객 주문 상태 스트림

#### GET /api/orders/:sessionId/stream

**목적**: 세션의 주문 상태 변경을 실시간으로 수신

**연결 시점**:
- 주문 생성 직후
- 주문 추적 화면 진입 시

**Request**:
```
GET /api/orders/session-789/stream
Headers: 
  - Accept: text/event-stream
  - Connection: keep-alive
  - Cache-Control: no-cache
```

**이벤트 타입**:

#### order-created
고객이 새로운 주문 생성
```
event: order-created
data: {"type": "order-created", "data": {"orderId": "order-100", "status": "pending", "totalAmount": 10000, "createdAt": "2026-08-31T12:30:00Z"}}
```

**처리**:
```typescript
eventSource.addEventListener('order-created', (event) => {
  const message = JSON.parse(event.data);
  const order = message.data;
  
  // 주문 목록에 추가
  dispatch({
    type: 'SET_ORDERS',
    payload: [...activeOrders, order]
  });
  
  // 토스트 알림
  showToast(`새 주문: ${order.orderId}`);
});
```

#### status-changed
주문 상태 변경 (pending → preparing → completed)
```
event: status-changed
data: {"type": "status-changed", "data": {"orderId": "order-100", "status": "preparing", "updatedAt": "2026-08-31T12:35:00Z"}}
```

**처리**:
```typescript
eventSource.addEventListener('status-changed', (event) => {
  const message = JSON.parse(event.data);
  const { orderId, status } = message.data;
  
  // 상태 업데이트
  dispatch({
    type: 'UPDATE_ORDER_STATUS',
    payload: { orderId, status }
  });
  
  // 완료 시 모달 표시
  if (status === 'completed') {
    showToast('준비가 완료되었습니다!', 'success');
  }
});
```

#### order-deleted
주문 삭제됨 (관리자가 삭제한 경우)
```
event: order-deleted
data: {"type": "order-deleted", "data": {"orderId": "order-100", "deletedAt": "2026-08-31T12:40:00Z"}}
```

**처리**:
```typescript
eventSource.addEventListener('order-deleted', (event) => {
  const message = JSON.parse(event.data);
  const { orderId } = message.data;
  
  // 주문 목록에서 제거
  dispatch({
    type: 'SET_ORDERS',
    payload: activeOrders.filter(o => o.orderId !== orderId)
  });
  
  // 경고
  showToast(`주문이 취소되었습니다: ${orderId}`, 'warning');
});
```

**클라이언트 구현 (재연결 로직)**:
```typescript
function useOrderSSE(sessionId: string | null) {
  const [sseConnected, setSseConnected] = useState(false);

  useEffect(() => {
    if (!sessionId) return;

    let eventSource: EventSource;
    let reconnectAttempt = 0;
    const MAX_BACKOFF = 8000;

    const connect = () => {
      try {
        eventSource = new EventSource(`/api/orders/${sessionId}/stream`);

        eventSource.addEventListener('order-created', (event) => {
          const message = JSON.parse(event.data);
          dispatch({ type: 'SET_ORDERS', payload: [message.data, ...activeOrders] });
        });

        eventSource.addEventListener('status-changed', (event) => {
          const message = JSON.parse(event.data);
          dispatch({ type: 'UPDATE_ORDER_STATUS', payload: message.data });
        });

        eventSource.addEventListener('order-deleted', (event) => {
          const message = JSON.parse(event.data);
          dispatch({
            type: 'SET_ORDERS',
            payload: activeOrders.filter(o => o.orderId !== message.data.orderId)
          });
        });

        eventSource.onerror = (error) => {
          console.error('SSE error:', error);
          eventSource.close();
          setSseConnected(false);

          // 재연결
          reconnectAttempt++;
          const delay = Math.min(
            Math.pow(2, reconnectAttempt - 1) * 1000,
            MAX_BACKOFF
          );
          setTimeout(connect, delay);
        };

        setSseConnected(true);
        reconnectAttempt = 0;
      } catch (error) {
        console.error('SSE connection error:', error);
      }
    };

    connect();

    return () => {
      if (eventSource) {
        eventSource.close();
        setSseConnected(false);
      }
    };
  }, [sessionId]);

  return sseConnected;
}
```

---

## 3. 메뉴 실시간 업데이트 (Admin SSE에서 수신)

**주의**: 고객 UI는 메뉴 실시간 업데이트를 SSE로 받지 않음.
- 대신 관리자가 메뉴 수정 시 Integration Contract의 Admin SSE에서 `menu-updated` 이벤트 발생
- 고객 UI는 폴링으로 주기적 새로고침 또는 수동 새로고침만 지원

**예상되는 향후 개선**:
```typescript
// 향후: Admin의 menu-updated 이벤트 감지 → 메뉴 목록 새로고침
eventSource.addEventListener('menu-updated', (event) => {
  const message = JSON.parse(event.data);
  const { menuId, price } = message.data;
  
  // 메뉴 목록 재조회
  fetchMenus(storeId).then(newMenus => {
    dispatch({ type: 'SET_MENUS', payload: newMenus });
  });
});
```

---

## 4. 에러 처리 전략

### 4.1 네트워크 오류

```typescript
async function fetchWithRetry(url: string, options = {}, maxRetries = 1) {
  let lastError;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch(url, options);

      if (response.ok) return response;

      // HTTP 오류 (4xx, 5xx)
      if (response.status === 401) {
        throw new Error('SESSION_EXPIRED');
      }
      if (response.status === 404) {
        throw new Error('NOT_FOUND');
      }
      if (response.status >= 500 && attempt < maxRetries) {
        // 서버 오류는 재시도
        await new Promise(resolve => setTimeout(resolve, 1000));
        continue;
      }

      const error = await response.json();
      throw new Error(error.error || `HTTP ${response.status}`);
    } catch (error) {
      lastError = error;

      if (error.message === 'SESSION_EXPIRED' || error.message === 'NOT_FOUND') {
        throw error; // 재시도 불가
      }

      if (attempt < maxRetries) {
        // 네트워크 오류는 재시도
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }
  }

  throw lastError;
}
```

### 4.2 세션 만료 처리

```typescript
function handleSessionExpired() {
  // 1. 모든 상태 초기화
  dispatch({ type: 'CLEAR_SESSION' });
  dispatch({ type: 'CLEAR_CART' });

  // 2. SSE 연결 해제
  closeSSE();

  // 3. 홈 화면으로 이동
  navigate('/');

  // 4. 알림
  showToast('세션이 만료되었습니다. 다시 접속해주세요.', 'warning');
}
```

---

## 5. API 호출 체크리스트

### 메뉴 조회
- [ ] storeId 포함 (localStorage에서)
- [ ] 응답 검증 (배열 형식)
- [ ] 캐싱 (메뉴 목록은 세션 중 1회만 조회)
- [ ] 에러 처리 (메뉴 없음, 네트워크 오류)

### 주문 생성
- [ ] 클라이언트 검증 (장바구니 비어있음 체크)
- [ ] sessionId 포함
- [ ] items 배열 형식 검증
- [ ] 응답에서 orderId 추출
- [ ] 성공 시 장바구니 초기화
- [ ] 실패 시 장바구니 비우기 (중복 주문 방지)

### 주문 목록 조회
- [ ] sessionId 포함 (URL 파라미터)
- [ ] 응답 필터링 (pending/preparing만 표시)
- [ ] 정렬 (최신 순)
- [ ] 401 응답 처리 (세션 만료)

### SSE 연결
- [ ] 적절한 시점에 연결 (주문 생성 직후)
- [ ] 모든 이벤트 타입 처리
- [ ] 자동 재연결 로직 (지수 백오프)
- [ ] 적절한 시점에 연결 해제 (화면 떠날 때)
- [ ] 메모리 누수 방지 (cleanup)

