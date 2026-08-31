# Unit 1: 고객 프론트엔드 - 프론트엔드 컴포넌트 구조

## 개요

고객 프론트엔드의 React 컴포넌트 계층 구조, Props, State 정의.

---

## 1. 컴포넌트 계층 구조

```
App (루트)
│
├─ AppLayout (기본 레이아웃)
│  └─ header, main, footer 구조
│
├─ ScreenRouter (화면 라우팅)
│  ├─ MenuScreen (메뉴 탐색)
│  ├─ CartScreen (장바구니 검토)
│  ├─ OrderConfirmScreen (주문 확인)
│  └─ OrderTrackingScreen (주문 추적)
│
├─ CustomerContext (전역 상태)
│
└─ SSEManager (실시간 이벤트)
```

---

## 2. 주요 컴포넌트 상세

### 2.1 App (루트 컴포넌트)

```typescript
interface AppProps {}

interface AppState {
  sessionId: string | null;
  sessionLoaded: boolean;
  sessionError: string | null;
}

// Props: 없음 (루트)
// State: Context를 통해 전역 관리

// 책임:
// 1. 세션 초기화 및 검증
// 2. Context Provider 래핑
// 3. 글로벌 에러 핸들링
// 4. SSEManager 마운트
```

**lifecycle**:
```typescript
useEffect(() => {
  // 1. localStorage에서 sessionId 복구
  const savedSession = localStorage.getItem('session');
  
  // 2. sessionId 유효성 확인
  if (savedSession && isSessionValid(savedSession)) {
    setSessionId(savedSession);
  } else {
    // 3. 새 세션 필요 → 서버에서 자동 인증
    initializeSession();
  }
}, []);
```

---

### 2.2 MenuScreen (메뉴 탐색)

```typescript
interface MenuScreenProps {}

interface MenuScreenState {
  menus: Menu[];
  selectedCategory: string;
  menusLoading: boolean;
  menusError: string | null;
}

// Props: 없음 (Context 사용)
// State: Context에서 전부 관리

// 자식 컴포넌트:
// - MenuList
// - CategoryFilter
// - MenuModal (상세 정보)
```

**구조**:
```
MenuScreen
├─ header: "메뉴"
├─ CategoryFilter (카테고리 드롭다운)
├─ MenuList (렌더링)
│  └─ MenuItem × N
│     └─ onClick → MenuModal
└─ MenuModal (상세 정보 + 장바구니 추가)
   ├─ MenuImage
   ├─ MenuName
   ├─ MenuPrice
   ├─ MenuDescription
   ├─ QuantityInput (1~99)
   └─ AddToCartButton
```

**동작**:
```typescript
// 메뉴 조회
useEffect(() => {
  if (sessionId) {
    fetchMenus(sessionId).then(setMenus);
  }
}, [sessionId]);

// 카테고리 필터링
const filteredMenus = useMemo(() => {
  if (selectedCategory === 'all') return menus;
  return menus.filter(m => m.category === selectedCategory);
}, [menus, selectedCategory]);

// 메뉴 추가
const handleAddToCart = (menu: Menu, quantity: number) => {
  dispatch({
    type: 'ADD_TO_CART',
    payload: menuToCartItem(menu, quantity)
  });
  showToast('장바구니에 추가되었습니다');
  closeModal();
};
```

---

### 2.3 CartScreen (장바구니)

```typescript
interface CartScreenProps {}

interface CartScreenState {
  cartItems: CartItem[];
  cartTotal: number;
}

// Props: 없음 (Context 사용)
// State: Context에서 전부 관리

// 자식 컴포넌트:
// - CartItemList
// - CartSummary
// - CartActions
```

**구조**:
```
CartScreen
├─ header: "장바구니"
├─ CartItemList
│  └─ CartItemRow × N
│     ├─ MenuName
│     ├─ UnitPrice × Quantity = Subtotal
│     ├─ QuantityInput (변경 가능)
│     └─ RemoveButton
├─ CartSummary
│  ├─ "총액: 14,000원"
│  └─ "항목 3개"
└─ CartActions
   ├─ ClearCartButton (전체 비우기)
   └─ OrderButton (주문하기)
```

**Props & State**:
```typescript
// CartItemRow
interface CartItemRowProps {
  item: CartItem;
  onQuantityChange: (menuId: string, newQuantity: number) => void;
  onRemove: (menuId: string) => void;
}

// CartSummary
interface CartSummaryProps {
  items: CartItem[];
  total: number;
}

// CartActions
interface CartActionsProps {
  isEmpty: boolean;
  onClearCart: () => void;
  onOrderClick: () => void;
}
```

**동작**:
```typescript
// 수량 변경
const handleQuantityChange = (menuId: string, newQuantity: number) => {
  if (newQuantity === 0) {
    handleRemoveItem(menuId);
  } else {
    dispatch({
      type: 'UPDATE_CART_ITEM',
      payload: { menuId, quantity: newQuantity }
    });
  }
};

// 장바구니 비우기
const handleClearCart = () => {
  showConfirmModal({
    title: '장바구니를 비우시겠습니까?',
    onConfirm: () => {
      dispatch({ type: 'CLEAR_CART' });
    }
  });
};

// 주문하기
const handleOrder = async () => {
  try {
    const order = await createOrder(cartItems, sessionId);
    dispatch({ type: 'SHOW_ORDER_CONFIRM', payload: order });
    dispatch({ type: 'SCREEN_CHANGE', payload: 'order-confirm' });
  } catch (error) {
    showError('주문 생성 실패');
  }
};
```

---

### 2.4 OrderConfirmScreen (주문 확인)

```typescript
interface OrderConfirmScreenProps {
  order: Order;
}

interface OrderConfirmScreenState {
  countdownSeconds: number; // 5초 카운트다운
}

// Props: Context에서 currentOrder 가져옴
// State: 로컬 상태 (countdownSeconds)
```

**구조**:
```
OrderConfirmScreen
├─ ConfirmIcon (✓)
├─ "주문이 완료되었습니다"
├─ OrderNumber: "#AB12CD"
├─ OrderTotal: "14,000원"
├─ OrderItems
│  └─ OrderItemRow × N
└─ CountdownMessage: "5초 후 메뉴로 돌아갑니다"
   └─ ProgressBar (5초 진행)
```

**동작**:
```typescript
useEffect(() => {
  const timer = setInterval(() => {
    setCountdownSeconds(prev => {
      if (prev <= 1) {
        // 시간 끝남
        dispatch({ type: 'CLEAR_CART' });
        dispatch({ type: 'SCREEN_CHANGE', payload: 'menu' });
        return 0;
      }
      return prev - 1;
    });
  }, 1000);

  return () => clearInterval(timer);
}, []);
```

---

### 2.5 OrderTrackingScreen (주문 추적)

```typescript
interface OrderTrackingScreenProps {}

interface OrderTrackingScreenState {
  activeOrders: Order[];
  ordersLoading: boolean;
  sseConnected: boolean;
}

// Props: 없음 (Context 사용)
// State: Context + 로컬 상태

// 자식 컴포넌트:
// - OrderList
// - OrderCard
// - SSEStatus
```

**구조**:
```
OrderTrackingScreen
├─ header: "주문 현황"
├─ SSEStatus
│  └─ "실시간 업데이트 중" (또는 "연결 끊김 중...")
├─ OrderList
│  └─ OrderCard × N
│     ├─ OrderNumber
│     ├─ OrderTime
│     ├─ OrderStatus (StatusBadge)
│     ├─ OrderItems
│     │  └─ OrderItemRow × N
│     └─ OrderTotal
└─ EmptyState (주문 없을 때)
   └─ "진행 중인 주문이 없습니다"
```

**Props & State**:
```typescript
// OrderCard
interface OrderCardProps {
  order: Order;
  onStatusChange: (orderId: string, newStatus: OrderStatus) => void;
}

// StatusBadge
interface StatusBadgeProps {
  status: OrderStatus;
}

// SSEStatus
interface SSEStatusProps {
  connected: boolean;
  lastUpdateTime: Date | null;
}
```

**동작**:
```typescript
// SSE 연결 및 이벤트 처리
useEffect(() => {
  if (!sessionId) return;

  const sse = new EventSource(
    `/api/orders/${sessionId}/stream`
  );

  sse.addEventListener('status-changed', (event) => {
    const data = JSON.parse(event.data);
    dispatch({
      type: 'UPDATE_ORDER_STATUS',
      payload: {
        orderId: data.orderId,
        status: data.status
      }
    });
  });

  return () => sse.close();
}, [sessionId]);

// 초기 주문 목록 조회
useEffect(() => {
  if (sessionId) {
    fetchOrders(sessionId).then(orders => {
      dispatch({ type: 'SET_ORDERS', payload: orders });
    });
  }
}, [sessionId]);
```

---

## 3. 컴포넌트별 Props & State 정리

| 컴포넌트 | Props | State (Local) | State (Context) |
|---------|-------|---------------|-----------------|
| App | - | sessionId | - |
| MenuScreen | - | - | menus, selectedCategory |
| MenuItem | menu, onSelect | modalOpen | - |
| CartScreen | - | - | cartItems, cartTotal |
| CartItemRow | item, onQty, onRemove | - | - |
| OrderConfirmScreen | - | countdown | currentOrder |
| OrderTrackingScreen | - | sseConnected | activeOrders |
| OrderCard | order, onStatusChange | - | - |

---

## 4. 폼 & 입력 컴포넌트

### QuantityInput (수량 입력)

```typescript
interface QuantityInputProps {
  value: number;              // 1~99
  onChange: (newValue: number) => void;
  disabled?: boolean;
}

// 기능:
// - 버튼: - (감소), + (증가)
// - 또는 텍스트 입력 (1~99 범위 검증)
// - 제약: 1 이상, 99 이하

// 동작:
// - 감소: value > 1 일 때만 활성
// - 증가: value < 99 일 때만 활성
// - 입력: 숫자만, 자동 범위 클램핑
```

### CategoryFilter (카테고리 필터)

```typescript
interface CategoryFilterProps {
  categories: string[];
  selectedCategory: string;
  onChange: (category: string) => void;
}

// 기능:
// - 드롭다운 (또는 선택 박스)
// - 옵션: ["all", "분식", "음료", ...]
// - 기본값: "all"

// 동작:
// - 선택 시 즉시 필터링 (MenuScreen 책임)
```

---

## 5. 모달 & 오버레이 컴포넌트

### MenuModal (메뉴 상세)

```typescript
interface MenuModalProps {
  menu: Menu;
  onAddToCart: (quantity: number) => void;
  onClose: () => void;
}

// 구성:
// - 배경 오버레이 (클릭 시 닫기)
// - 메뉴 이미지
// - 메뉴 정보 (이름, 가격, 설명, 카테고리)
// - 수량 입력기
// - "장바구니 추가" 버튼
// - 닫기 버튼 (X)
```

### ConfirmModal (확인 모달)

```typescript
interface ConfirmModalProps {
  title: string;
  message?: string;
  onConfirm: () => void;
  onCancel?: () => void;
  confirmText?: string;
  cancelText?: string;
}

// 용도:
// - 장바구니 비우기 확인
// - 주문 취소 확인
// - 세션 만료 경고
```

---

## 6. Context 구조

```typescript
interface CustomerContextState {
  // 세션
  sessionId: string | null;
  expiresAt: Date | null;
  sessionWarned: boolean;

  // 메뉴
  menus: Menu[];
  selectedCategory: string;
  menusLoading: boolean;

  // 장바구니
  cartItems: CartItem[];
  cartTotal: number;

  // 주문
  activeOrders: Order[];
  currentOrder: Order | null;
  ordersLoading: boolean;

  // UI 상태
  currentScreen: 'menu' | 'cart' | 'order-confirm' | 'order-tracking';
  sseConnected: boolean;
}

interface CustomerContextActions {
  setSession: (session: TableSession) => void;
  addToCart: (item: CartItem) => void;
  removeFromCart: (menuId: string) => void;
  updateCartItem: (menuId: string, quantity: number) => void;
  clearCart: () => void;
  setOrders: (orders: Order[]) => void;
  updateOrderStatus: (orderId: string, status: OrderStatus) => void;
  showOrderConfirm: (order: Order) => void;
  changeScreen: (screen: string) => void;
  setSseConnected: (connected: boolean) => void;
}

type CustomerContextValue = CustomerContextState & CustomerContextActions;

// 사용:
const context = useContext(CustomerContext);
```

---

## 7. Hooks 정의

### useCustomerState

```typescript
function useCustomerState() {
  const context = useContext(CustomerContext);
  if (!context) {
    throw new Error('useCustomerState must be used within CustomerProvider');
  }
  return context;
}
```

### useSessionTimeout

```typescript
function useSessionTimeout(sessionId: string | null, expiresAt: Date | null) {
  useEffect(() => {
    if (!expiresAt) return;

    const now = Date.now();
    const expireMs = new Date(expiresAt).getTime();
    const warningMs = expireMs - 10 * 60 * 1000;

    // 경고 타이머
    const warningTimer = setTimeout(() => {
      dispatch({ type: 'SHOW_SESSION_WARNING' });
    }, Math.max(0, warningMs - now));

    // 만료 타이머
    const expireTimer = setTimeout(() => {
      dispatch({ type: 'CLEAR_SESSION' });
    }, Math.max(0, expireMs - now));

    return () => {
      clearTimeout(warningTimer);
      clearTimeout(expireTimer);
    };
  }, [expiresAt]);
}
```

### useSSE

```typescript
function useSSE(sessionId: string | null) {
  useEffect(() => {
    if (!sessionId) return;

    let eventSource: EventSource;
    let reconnectAttempt = 0;
    const MAX_BACKOFF = 8000; // 8초

    const connect = () => {
      eventSource = new EventSource(
        `/api/orders/${sessionId}/stream`
      );

      eventSource.addEventListener('status-changed', (event) => {
        const data = JSON.parse(event.data);
        dispatch({
          type: 'UPDATE_ORDER_STATUS',
          payload: data
        });
      });

      eventSource.addEventListener('order-created', (event) => {
        const data = JSON.parse(event.data);
        // 처리...
      });

      eventSource.onerror = () => {
        eventSource.close();
        reconnectAttempt++;
        const delay = Math.min(
          Math.pow(2, reconnectAttempt - 1) * 1000,
          MAX_BACKOFF
        );
        setTimeout(connect, delay);
      };
    };

    connect();

    return () => eventSource?.close();
  }, [sessionId]);
}
```

---

## 8. 화면 흐름 다이어그램

```
App (진입)
  ↓
세션 검증
  ├─ 유효 → 메뉴 화면
  └─ 무효 → 세션 초기화 → 메뉴 화면
  ↓
MenuScreen (메뉴 탐색)
  ├─ 메뉴 상세 보기 → MenuModal
  └─ 장바구니 추가
  ↓
CartScreen (장바구니 검토)
  ├─ 수량 변경
  ├─ 항목 제거
  └─ 주문하기
  ↓
OrderConfirmScreen (주문 확인, 5초)
  ↓ 자동 이동
MenuScreen (메뉴로 돌아감)
  ↓
OrderTrackingScreen (주문 추적)
  ├─ SSE로 상태 실시간 업데이트
  └─ 완료 시 완료 알림
```

