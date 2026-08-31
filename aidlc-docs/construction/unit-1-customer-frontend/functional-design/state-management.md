# Unit 1: 고객 프론트엔드 - 상태 관리 아키텍처

## 개요

고객 프론트엔드의 전역 상태 관리 구조 및 Context API 패턴.

---

## 1. 상태 계층 구조

```
전역 상태 (Context API)
├─ 세션 상태 (SessionState)
│  ├─ sessionId
│  ├─ expiresAt
│  ├─ sessionWarned
│  └─ sessionLoading
│
├─ 메뉴 상태 (MenuState)
│  ├─ menus: Menu[]
│  ├─ selectedCategory: string
│  ├─ menusLoading: boolean
│  └─ menusError: string | null
│
├─ 장바구니 상태 (CartState)
│  ├─ cartItems: CartItem[]
│  └─ cartTotal: number (계산된 값)
│
├─ 주문 상태 (OrderState)
│  ├─ activeOrders: Order[]
│  ├─ currentOrder: Order | null
│  ├─ ordersLoading: boolean
│  └─ ordersError: string | null
│
└─ UI 상태 (UIState)
   ├─ currentScreen: string
   ├─ sseConnected: boolean
   ├─ modalOpen: boolean
   ├─ toastMessage: string | null
   └─ error: string | null
```

---

## 2. Context 정의

### 2.1 CustomerContext 인터페이스

```typescript
// State 인터페이스
interface CustomerUIState {
  // 세션
  sessionId: string | null;
  expiresAt: Date | null;
  sessionWarned: boolean;
  sessionLoading: boolean;

  // 메뉴
  menus: Menu[];
  selectedCategory: string;
  menusLoading: boolean;
  menusError: string | null;

  // 장바구니
  cartItems: CartItem[];

  // 주문
  activeOrders: Order[];
  currentOrder: Order | null;
  ordersLoading: boolean;
  ordersError: string | null;

  // UI
  currentScreen: 'menu' | 'cart' | 'order-confirm' | 'order-tracking';
  sseConnected: boolean;
  toastMessage: string | null;
  toastType: 'info' | 'success' | 'warning' | 'error';
}

// Action 타입
type CustomerUIAction =
  // 세션
  | { type: 'SET_SESSION'; payload: TableSession }
  | { type: 'SHOW_SESSION_WARNING' }
  | { type: 'CLEAR_SESSION' }
  | { type: 'SET_SESSION_LOADING'; payload: boolean }

  // 메뉴
  | { type: 'SET_MENUS'; payload: Menu[] }
  | { type: 'SET_SELECTED_CATEGORY'; payload: string }
  | { type: 'SET_MENUS_LOADING'; payload: boolean }
  | { type: 'SET_MENUS_ERROR'; payload: string | null }
  | { type: 'UPDATE_MENU'; payload: Menu }

  // 장바구니
  | { type: 'ADD_TO_CART'; payload: CartItem }
  | { type: 'REMOVE_FROM_CART'; payload: string } // menuId
  | { type: 'UPDATE_CART_ITEM'; payload: { menuId: string; quantity: number } }
  | { type: 'CLEAR_CART' }

  // 주문
  | { type: 'SET_ORDERS'; payload: Order[] }
  | { type: 'UPDATE_ORDER_STATUS'; payload: { orderId: string; status: OrderStatus } }
  | { type: 'SET_CURRENT_ORDER'; payload: Order | null }
  | { type: 'SET_ORDERS_LOADING'; payload: boolean }
  | { type: 'SET_ORDERS_ERROR'; payload: string | null }

  // UI
  | { type: 'CHANGE_SCREEN'; payload: CustomerUIState['currentScreen'] }
  | { type: 'SET_SSE_CONNECTED'; payload: boolean }
  | { type: 'SHOW_TOAST'; payload: { message: string; type: 'info' | 'success' | 'warning' | 'error' } }
  | { type: 'HIDE_TOAST' }
  | { type: 'SET_ERROR'; payload: string | null };

// Context 값
interface CustomerUIContextValue extends CustomerUIState {
  dispatch: (action: CustomerUIAction) => void;
}

// Context 생성
const CustomerContext = createContext<CustomerUIContextValue | null>(null);
```

---

## 2. Reducer 구현

```typescript
function customerUIReducer(
  state: CustomerUIState,
  action: CustomerUIAction
): CustomerUIState {
  switch (action.type) {
    // ============ 세션 관련 ============
    case 'SET_SESSION': {
      const session = action.payload;
      return {
        ...state,
        sessionId: session.sessionId,
        expiresAt: new Date(session.expiresAt),
        sessionLoading: false,
        sessionWarned: false
      };
    }

    case 'SHOW_SESSION_WARNING': {
      return {
        ...state,
        sessionWarned: true
      };
    }

    case 'CLEAR_SESSION': {
      return {
        ...state,
        sessionId: null,
        expiresAt: null,
        sessionWarned: false,
        cartItems: [],
        activeOrders: [],
        currentOrder: null,
        currentScreen: 'menu'
      };
    }

    case 'SET_SESSION_LOADING': {
      return {
        ...state,
        sessionLoading: action.payload
      };
    }

    // ============ 메뉴 관련 ============
    case 'SET_MENUS': {
      return {
        ...state,
        menus: action.payload,
        menusLoading: false,
        menusError: null
      };
    }

    case 'SET_SELECTED_CATEGORY': {
      return {
        ...state,
        selectedCategory: action.payload
      };
    }

    case 'SET_MENUS_LOADING': {
      return {
        ...state,
        menusLoading: action.payload
      };
    }

    case 'SET_MENUS_ERROR': {
      return {
        ...state,
        menusError: action.payload,
        menusLoading: false
      };
    }

    case 'UPDATE_MENU': {
      const updatedMenus = state.menus.map(m =>
        m.menuId === action.payload.menuId ? action.payload : m
      );
      return {
        ...state,
        menus: updatedMenus
      };
    }

    // ============ 장바구니 관련 ============
    case 'ADD_TO_CART': {
      const newItem = action.payload;
      
      // 이미 존재하는 항목인지 확인
      const existingIndex = state.cartItems.findIndex(
        item => item.menuId === newItem.menuId
      );

      let updatedCart;
      if (existingIndex >= 0) {
        // 기존 항목: 수량 증가
        updatedCart = [...state.cartItems];
        const existing = updatedCart[existingIndex];
        updatedCart[existingIndex] = {
          ...existing,
          quantity: existing.quantity + newItem.quantity,
          subtotal: existing.unitPrice * (existing.quantity + newItem.quantity)
        };
      } else {
        // 새 항목 추가
        updatedCart = [...state.cartItems, newItem];
      }

      // localStorage 동기화
      localStorage.setItem('cart', JSON.stringify(updatedCart));

      return {
        ...state,
        cartItems: updatedCart
      };
    }

    case 'REMOVE_FROM_CART': {
      const menuId = action.payload;
      const updatedCart = state.cartItems.filter(item => item.menuId !== menuId);

      localStorage.setItem('cart', JSON.stringify(updatedCart));

      return {
        ...state,
        cartItems: updatedCart
      };
    }

    case 'UPDATE_CART_ITEM': {
      const { menuId, quantity } = action.payload;

      if (quantity === 0) {
        // 수량 0 = 제거
        return customerUIReducer(state, { type: 'REMOVE_FROM_CART', payload: menuId });
      }

      const updatedCart = state.cartItems.map(item => {
        if (item.menuId === menuId) {
          return {
            ...item,
            quantity,
            subtotal: item.unitPrice * quantity
          };
        }
        return item;
      });

      localStorage.setItem('cart', JSON.stringify(updatedCart));

      return {
        ...state,
        cartItems: updatedCart
      };
    }

    case 'CLEAR_CART': {
      localStorage.removeItem('cart');

      return {
        ...state,
        cartItems: []
      };
    }

    // ============ 주문 관련 ============
    case 'SET_ORDERS': {
      return {
        ...state,
        activeOrders: action.payload,
        ordersLoading: false,
        ordersError: null
      };
    }

    case 'UPDATE_ORDER_STATUS': {
      const { orderId, status } = action.payload;
      const updatedOrders = state.activeOrders.map(order => {
        if (order.orderId === orderId) {
          return {
            ...order,
            status,
            updatedAt: new Date().toISOString()
          };
        }
        return order;
      });

      return {
        ...state,
        activeOrders: updatedOrders,
        currentOrder: state.currentOrder?.orderId === orderId
          ? { ...state.currentOrder, status, updatedAt: new Date().toISOString() }
          : state.currentOrder
      };
    }

    case 'SET_CURRENT_ORDER': {
      return {
        ...state,
        currentOrder: action.payload
      };
    }

    case 'SET_ORDERS_LOADING': {
      return {
        ...state,
        ordersLoading: action.payload
      };
    }

    case 'SET_ORDERS_ERROR': {
      return {
        ...state,
        ordersError: action.payload,
        ordersLoading: false
      };
    }

    // ============ UI 관련 ============
    case 'CHANGE_SCREEN': {
      return {
        ...state,
        currentScreen: action.payload
      };
    }

    case 'SET_SSE_CONNECTED': {
      return {
        ...state,
        sseConnected: action.payload
      };
    }

    case 'SHOW_TOAST': {
      return {
        ...state,
        toastMessage: action.payload.message,
        toastType: action.payload.type
      };
    }

    case 'HIDE_TOAST': {
      return {
        ...state,
        toastMessage: null
      };
    }

    case 'SET_ERROR': {
      return {
        ...state,
        error: action.payload
      };
    }

    default:
      return state;
  }
}

// 초기 상태
const initialState: CustomerUIState = {
  // 세션
  sessionId: null,
  expiresAt: null,
  sessionWarned: false,
  sessionLoading: true,

  // 메뉴
  menus: [],
  selectedCategory: 'all',
  menusLoading: false,
  menusError: null,

  // 장바구니
  cartItems: [],

  // 주문
  activeOrders: [],
  currentOrder: null,
  ordersLoading: false,
  ordersError: null,

  // UI
  currentScreen: 'menu',
  sseConnected: false,
  toastMessage: null,
  toastType: 'info'
};
```

---

## 3. Provider 컴포넌트

```typescript
interface CustomerProviderProps {
  children: React.ReactNode;
}

function CustomerProvider({ children }: CustomerProviderProps) {
  const [state, dispatch] = useReducer(customerUIReducer, initialState);

  // 세션 초기화
  useEffect(() => {
    const initializeSession = async () => {
      try {
        dispatch({ type: 'SET_SESSION_LOADING', payload: true });

        // localStorage에서 세션 복구 시도
        const savedSession = localStorage.getItem('session');
        if (savedSession) {
          const session = JSON.parse(savedSession);
          const expiresAt = new Date(session.expiresAt);

          if (expiresAt > new Date()) {
            // 세션 유효
            dispatch({ type: 'SET_SESSION', payload: session });
            return;
          }
        }

        // 새 세션 생성 (자동 인증)
        // const newSession = await fetchSession();
        // dispatch({ type: 'SET_SESSION', payload: newSession });

      } catch (error) {
        console.error('Session initialization error:', error);
        dispatch({ type: 'SET_ERROR', payload: 'Failed to initialize session' });
      }
    };

    initializeSession();
  }, []);

  // 장바구니 복구
  useEffect(() => {
    const savedCart = localStorage.getItem('cart');
    if (savedCart) {
      try {
        const cartItems = JSON.parse(savedCart);
        // Context에 복구 (Action이 필요하면 추가)
        // dispatch({ type: 'RESTORE_CART', payload: cartItems });
      } catch (error) {
        console.error('Cart recovery error:', error);
      }
    }
  }, []);

  // 세션 만료 감시
  useEffect(() => {
    if (!state.expiresAt) return;

    const now = new Date();
    const expiresAt = new Date(state.expiresAt);
    const warningTime = new Date(expiresAt.getTime() - 10 * 60 * 1000);

    if (now >= expiresAt) {
      // 이미 만료됨
      dispatch({ type: 'CLEAR_SESSION' });
      return;
    }

    // 경고 타이머
    const warningTimeout = setTimeout(() => {
      dispatch({ type: 'SHOW_SESSION_WARNING' });
    }, warningTime.getTime() - now.getTime());

    // 만료 타이머
    const expireTimeout = setTimeout(() => {
      dispatch({ type: 'CLEAR_SESSION' });
    }, expiresAt.getTime() - now.getTime());

    return () => {
      clearTimeout(warningTimeout);
      clearTimeout(expireTimeout);
    };
  }, [state.expiresAt]);

  const contextValue: CustomerUIContextValue = {
    ...state,
    dispatch
  };

  return (
    <CustomerContext.Provider value={contextValue}>
      {children}
    </CustomerContext.Provider>
  );
}

export default CustomerProvider;
```

---

## 4. Custom Hooks

### useCustomerState

```typescript
function useCustomerState(): CustomerUIContextValue {
  const context = useContext(CustomerContext);
  if (!context) {
    throw new Error('useCustomerState must be used within CustomerProvider');
  }
  return context;
}
```

### useCart

```typescript
function useCart() {
  const { cartItems, dispatch } = useCustomerState();

  const total = useMemo(() => {
    return cartItems.reduce((sum, item) => sum + item.subtotal, 0);
  }, [cartItems]);

  const addItem = useCallback((item: CartItem) => {
    dispatch({ type: 'ADD_TO_CART', payload: item });
  }, [dispatch]);

  const removeItem = useCallback((menuId: string) => {
    dispatch({ type: 'REMOVE_FROM_CART', payload: menuId });
  }, [dispatch]);

  const updateItem = useCallback((menuId: string, quantity: number) => {
    dispatch({ type: 'UPDATE_CART_ITEM', payload: { menuId, quantity } });
  }, [dispatch]);

  const clear = useCallback(() => {
    dispatch({ type: 'CLEAR_CART' });
  }, [dispatch]);

  return {
    items: cartItems,
    total,
    addItem,
    removeItem,
    updateItem,
    clear,
    isEmpty: cartItems.length === 0
  };
}
```

### useOrders

```typescript
function useOrders() {
  const { activeOrders, dispatch } = useCustomerState();

  const updateStatus = useCallback((orderId: string, status: OrderStatus) => {
    dispatch({
      type: 'UPDATE_ORDER_STATUS',
      payload: { orderId, status }
    });
  }, [dispatch]);

  const setOrders = useCallback((orders: Order[]) => {
    dispatch({ type: 'SET_ORDERS', payload: orders });
  }, [dispatch]);

  return {
    orders: activeOrders,
    updateStatus,
    setOrders
  };
}
```

### useToast

```typescript
function useToast() {
  const { dispatch } = useCustomerState();

  const show = useCallback((message: string, type: 'info' | 'success' | 'warning' | 'error' = 'info') => {
    dispatch({ type: 'SHOW_TOAST', payload: { message, type } });
    
    // 3초 후 자동 종료
    setTimeout(() => {
      dispatch({ type: 'HIDE_TOAST' });
    }, 3000);
  }, [dispatch]);

  return { show };
}
```

---

## 5. 상태 흐름 다이어그램

```
초기화
  ↓
sessionId 로드 (localStorage)
  ↓
메뉴 로드 (GET /api/menus)
  ↓
[메뉴 화면]
  ├─ 메뉴 선택 → MenuModal
  ├─ "추가" → ADD_TO_CART
  └─ "장바구니" 클릭 → CHANGE_SCREEN('cart')
  ↓
[장바구니 화면]
  ├─ 수량 변경 → UPDATE_CART_ITEM
  ├─ 항목 제거 → REMOVE_FROM_CART
  ├─ "장바구니 비우기" → CLEAR_CART
  └─ "주문하기" → POST /api/orders
  ↓
POST /api/orders 성공
  ├─ SET_CURRENT_ORDER
  ├─ CHANGE_SCREEN('order-confirm')
  └─ CLEAR_CART
  ↓
[주문 확인 화면] (5초)
  ↓ 자동 이동
[메뉴 화면]
  ↓
고객이 "주문 현황" 클릭
  ├─ GET /api/orders/:sessionId → SET_ORDERS
  ├─ CHANGE_SCREEN('order-tracking')
  └─ SSE /api/orders/:sessionId/stream 연결
  ↓
[주문 추적 화면]
  ├─ SSE status-changed → UPDATE_ORDER_STATUS
  └─ SSE order-deleted → 목록에서 제거
```

---

## 6. 메모리 관리

### localStorage 동기화

```typescript
// 장바구니 localStorage 동기화
useEffect(() => {
  localStorage.setItem('cart', JSON.stringify(state.cartItems));
}, [state.cartItems]);

// 세션 localStorage 동기화
useEffect(() => {
  if (state.sessionId && state.expiresAt) {
    localStorage.setItem('session', JSON.stringify({
      sessionId: state.sessionId,
      expiresAt: state.expiresAt.toISOString()
    }));
  } else {
    localStorage.removeItem('session');
  }
}, [state.sessionId, state.expiresAt]);
```

### 타이머 정리

```typescript
// Cleanup 보장
useEffect(() => {
  const timers: NodeJS.Timeout[] = [];

  // ... 타이머 생성 ...
  const timer = setTimeout(() => {}, 1000);
  timers.push(timer);

  return () => {
    timers.forEach(t => clearTimeout(t));
  };
}, []);
```

---

## 7. 성능 최적화

### Memoization

```typescript
// 필터된 메뉴 (카테고리별)
const filteredMenus = useMemo(() => {
  if (state.selectedCategory === 'all') return state.menus;
  return state.menus.filter(m => m.category === state.selectedCategory);
}, [state.menus, state.selectedCategory]);

// 장바구니 총액
const cartTotal = useMemo(() => {
  return state.cartItems.reduce((sum, item) => sum + item.subtotal, 0);
}, [state.cartItems]);
```

### useCallback

```typescript
// 콜백 메모이제이션 (자식 컴포넌트 재렌더링 방지)
const handleAddToCart = useCallback((item: CartItem) => {
  dispatch({ type: 'ADD_TO_CART', payload: item });
}, [dispatch]);
```

