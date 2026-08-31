# Component Dependencies & Communication

## 의존성 행렬 (Dependency Matrix)

```
FROM / TO        | Customer UI | Admin UI | Auth | Order | Menu | Table | Realtime | DB
-----------------|-------------|----------|------|-------|------|-------|----------|-----
Customer UI      | -           | X        | X    | ✓     | ✓    | X     | ✓        | X
Admin UI         | X           | -        | ✓    | ✓     | ✓    | ✓     | ✓        | X
AuthService      | -           | -        | -    | X     | X    | X     | X        | ✓
OrderService     | -           | -        | X    | -     | ✓    | X     | ✓        | ✓
MenuService      | -           | -        | X    | X     | -    | X     | ✓        | ✓
TableService     | -           | -        | X    | ✓     | X    | -     | ✓        | ✓
RealtimeService  | -           | -        | X    | X     | X    | X     | -        | X
UserRepository   | -           | -        | ✓    | X     | X    | X     | X        | ✓
SessionRepository| -           | -        | X    | X     | X    | ✓     | X        | ✓
OrderRepository  | -           | -        | X    | ✓     | ✓    | ✓     | X        | ✓
MenuRepository   | -           | -        | X    | X     | ✓    | X     | X        | ✓
TableRepository  | -           | -        | X    | X     | X    | ✓     | X        | ✓

✓ = 직접 의존
X = 의존 없음
- = 자기 자신
```

---

## 컴포넌트별 의존성 그래프

### Customer UI (고객 웹 인터페이스)
```
Customer UI
├── OrderService (API 호출)
│   ├── OrderRepository
│   ├── MenuRepository
│   └── RealtimeService (SSE 구독)
│       └── (이벤트 수신만)
└── MenuService (API 호출)
    └── MenuRepository

로컬 저장소:
├── localStorage (설정: storeId, tableId, sessionId)
└── localStorage (장바구니)
```

**의존성 유형**: 
- REST API (비동기)
- SSE (구독)
- localStorage (클라이언트)

---

### Admin UI (관리자 웹 인터페이스)
```
Admin UI
├── AuthService (JWT 로그인/검증)
│   └── UserRepository
├── OrderService (주문 상태 변경)
│   ├── OrderRepository
│   └── RealtimeService (이벤트 수신)
├── MenuService (메뉴 CRUD)
│   └── MenuRepository
├── TableService (테이블 관리)
│   ├── SessionService
│   ├── OrderRepository
│   └── TableRepository
└── RealtimeService (SSE 구독)
    └── (이벤트 수신)

로컬 저장소:
└── localStorage (JWT 토큰)
```

**의존성 유형**:
- REST API (비동기)
- SSE (구독)
- localStorage (토큰 저장)

---

### AuthService (인증)
```
AuthService
├── UserRepository
│   └── Database (Admin 테이블)
├── bcryptjs (비밀번호 해싱)
└── jsonwebtoken (JWT 생성/검증)

의존성 방향: 
← AuthController
← AdminUI (로그인 요청)
```

---

### OrderService (주문)
```
OrderService
├── OrderRepository
│   └── Database (Order 테이블)
├── MenuRepository
│   └── Database (Menu 테이블)
├── RealtimeService (이벤트 브로드캐스트)
└── 선택 의존:
    └── SessionService (세션 검증)

의존성 방향:
← OrderController
← CustomerUI (주문 생성)
← AdminUI (상태 변경)
→ RealtimeService (업데이트 알림)
```

---

### MenuService (메뉴)
```
MenuService
├── MenuRepository
│   └── Database (Menu 테이블)
└── RealtimeService (메뉴 변경 알림)

의존성 방향:
← MenuController
← CustomerUI (메뉴 조회)
← AdminUI (메뉴 CRUD)
→ RealtimeService (메뉴 변경 이벤트)
```

---

### TableService (테이블)
```
TableService
├── SessionService
│   └── SessionRepository
│       └── Database (TableSession 테이블)
├── OrderService
│   └── OrderRepository
│       └── Database (Order 테이블)
├── TableRepository
│   └── Database (Table 테이블)
└── RealtimeService (상태 변경 알림)

의존성 방향:
← TableController
← AdminUI (테이블 관리)
→ RealtimeService (이용 완료 이벤트)
```

---

### SessionService (세션)
```
SessionService
├── SessionRepository
│   └── Database (TableSession 테이블)
└── OrderService (선택)
    └── 주문 → OrderHistory 이동

의존성 방향:
← TableService
← 테이블 초기 설정
← 테이블 이용 완료
```

---

### RealtimeService (실시간)
```
RealtimeService
├── EventEmitter (이벤트 발행)
└── Express Response (SSE 스트림)

의존성 방향:
← OrderService (주문 이벤트)
← MenuService (메뉴 이벤트)
← TableService (테이블 이벤트)
← SessionService (세션 이벤트)
→ CustomerUI (SSE 수신)
→ AdminUI (SSE 수신)
```

---

## 데이터 흐름 (Data Flow)

### 주문 생성 흐름
```
고객 웹 UI
    ↓ POST /api/orders (items[])
OrderController.createOrder()
    ↓
OrderService.createOrder()
    ├─ validateItems() → MenuRepository.findById()
    ├─ calculateTotal() → [PBT 검증]
    └─ OrderRepository.create()
        ↓ INSERT Order
    Database (Order 테이블)
    ↓
RealtimeService.broadcastOrderCreated()
    ├─→ 관리자 UI (SSE: order-created)
    └─→ 고객 UI (주문번호 응답)
```

### 주문 상태 변경 흐름
```
관리자 UI
    ↓ PATCH /api/orders/:orderId/status
OrderController.updateOrderStatus()
    ↓
OrderService.updateOrderStatus()
    ├─ validateStatusTransition() [PBT: 유효한 전환만]
    └─ OrderRepository.update()
        ↓ UPDATE Order
    Database (Order 테이블)
    ↓
RealtimeService.broadcastStatusChanged()
    ├─→ 관리자 UI (SSE: status-changed)
    └─→ 고객 UI (SSE: status-changed)
```

### 테이블 이용 완료 흐름
```
관리자 UI
    ↓ PATCH /api/admin/tables/:tableId/complete
TableController.completeTableSession()
    ↓
TableService.completeTableSession()
    ├─ SessionService.endSession()
    ├─ BEGIN TRANSACTION
    ├─ OrderRepository.moveOrdersToHistory()
    │   ├─ INSERT into OrderHistory
    │   └─ DELETE from Order
    ├─ TableRepository.resetTableState()
    │   └─ UPDATE Table SET totalAmount=0
    ├─ COMMIT
    └─ RealtimeService.broadcastTableCompleted()
        ├─→ 관리자 UI (SSE: table-completed)
        └─→ Database (OrderHistory 저장 완료)
```

---

## 통신 패턴 (Communication Patterns)

### 1. REST API (동기)
**사용 대상**: 모든 CRUD 작업, 데이터 조회

```
Client
  ↓ HTTP Request (GET/POST/PUT/PATCH/DELETE)
Controller
  ↓ 요청 검증 & 파싱
Service
  ↓ 비즈니스 로직 처리
Repository
  ↓ 데이터 접근
Database
  ↓ (결과 반환)
Client ← HTTP Response (JSON)
```

**응답 지연**: < 500ms (목표)

---

### 2. SSE (비동기, 서버 → 클라이언트)
**사용 대상**: 실시간 업데이트

```
Client
  ↓ GET /api/orders/:sessionId/stream
  ↓ SSE 연결 수립
RealtimeService
  ↓ 클라이언트 등록
  
[이벤트 발생]
Service (OrderService, MenuService, TableService)
  ↓ RealtimeService.broadcastEvent()
  ↓ 모든 구독자에게 이벤트 전송
Client ← SSE: event data
```

**업데이트 지연**: < 2초 (목표)  
**재연결**: 지수 백오프 (1s, 2s, 4s)

---

### 3. localStorage (클라이언트 저장)
**사용 대상**: 세션/설정/장바구니

```
Customer UI
├─ 저장: localStorage.setItem('session', JSON.stringify(sessionData))
├─ 조회: JSON.parse(localStorage.getItem('session'))
└─ 삭제: localStorage.removeItem('session')

저장 데이터:
├─ session: { storeId, tableId, sessionId }
└─ cart: { items: [{ menuId, quantity }] }

Admin UI
├─ 저장: localStorage.setItem('token', jwtToken)
├─ 조회: localStorage.getItem('token')
└─ 검증: JWT 만료 여부 확인
```

---

## 의존성 순환 방지 (Circular Dependency Prevention)

### ✅ 안전한 의존성
```
Controller → Service → Repository → Database
```

### ❌ 순환 의존성 (방지해야 함)
```
Service A → Service B
Service B → Service A  ← 순환!
```

### 해결책
- **이벤트 기반**: RealtimeService를 통한 느슨한 결합
- **Repository 패턴**: 데이터 접근 추상화로 의존성 단방향 유지
- **의존성 주입**: 명시적 의존성 선언

---

## 느슨한 결합 (Loose Coupling)

### RealtimeService를 통한 느슨한 결합
```
OrderService
├─ 직접 의존하지 않음 ❌ → OrderUI.refresh()
├─ 느슨하게 결합 ✓ → RealtimeService.broadcast()
└─ UI는 RealtimeService 구독

이점:
├─ OrderService는 UI를 모름
├─ UI가 여러 개여도 OK
├─ 새로운 UI 추가 시 OrderService 수정 불필요
└─ 테스트 용이
```

---

## 강한 결합 식별 및 제거

### 현재 구조에서 강한 결합
```
OrderService → OrderRepository (OK - 필요한 결합)
OrderService → MenuRepository (OK - 메뉴 가격 필요)
```

### 제거된 강한 결합
```
❌ OrderService → CustomerUI (직접 UI 업데이트)
  → ✓ RealtimeService.broadcast() 사용

❌ AuthService → AdminUI (직접 리다이렉트)
  → ✓ JWT 토큰 반환, UI에서 처리
```

---

## 확장성 고려 (Future Scalability)

### 현재 (모놀리식)
```
Customer UI ─┐
             ├─→ Express 서버 ─→ SQLite
Admin UI ────┘
```

### 향후 (마이크로서비스) - 가능한 구조
```
Customer UI ─→ Customer Service ─┐
                                  ├─→ Order Service ─→ PostgreSQL
Admin UI ─────→ Admin Service ───┘
```

**현재 설계의 장점**:
- 서비스 경계가 명확 (OrderService, MenuService 등)
- 의존성이 단방향
- 향후 마이크로서비스로 분리 용이

---

## 요약

| 컴포넌트 | 주요 의존성 | 결합도 | 변경 영향도 |
|---------|-----------|-------|----------|
| Controller | Service | 약함 | 낮음 |
| Service | Repository + 다른 Service | 중간 | 중간 |
| Repository | Database | 강함 | 높음 |
| RealtimeService | - | 약함 | 낮음 |

**결론**: 계층화 아키텍처로 의존성이 단방향이고, RealtimeService를 통해 느슨한 결합 달성.
