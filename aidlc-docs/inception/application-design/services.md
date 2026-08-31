# Service Layer Design

## 서비스 계층 개요

서비스 계층은 비즈니스 로직을 중앙화하고, 컨트롤러와 저장소 계층을 연결합니다.

```
컨트롤러 계층
    ↓
┌─────────────────────────────────────┐
│       Service 계층 (비즈니스 로직)     │
├─────────────────────────────────────┤
│ AuthService                         │ ← JWT, 비밀번호
│ SessionService                      │ ← 세션 라이프사이클
│ OrderService                        │ ← 주문, 가격 계산 (PBT)
│ MenuService                         │ ← 메뉴 CRUD
│ TableService                        │ ← 테이블 관리
│ RealtimeService                     │ ← SSE 브로드캐스트
└─────────────────────────────────────┘
    ↓
저장소 계층 (데이터 접근)
```

---

## 1. AuthService

### 목적
관리자 인증 및 JWT 토큰 생성/검증

### 책임
- 관리자 자격증명 검증
- JWT 토큰 생성 (16시간 만료)
- 비밀번호 bcrypt 해싱
- 로그인 시도 제한 (Brute Force 방지)

### 의존성
- UserRepository — 관리자 데이터 조회
- bcryptjs — 비밀번호 해싱
- jsonwebtoken — JWT 토큰

### 핵심 흐름
```
POST /api/auth/login
  → AuthService.authenticate()
  → UserRepository.findByUsernameAndStore()
  → bcrypt.compare() ← 비밀번호 검증
  → JWT.sign() ← 토큰 생성
  → 토큰 반환
```

---

## 2. SessionService

### 목적
테이블 세션 생성, 유효성 검증, 종료 관리

### 책임
- 테이블 세션 생성 (16시간 유효기간)
- 세션 만료 여부 확인
- 세션 종료 및 주문 이동
- 세션별 주문 조회

### 의존성
- SessionRepository — 세션 데이터
- OrderRepository — 주문 데이터
- OrderService — 주문 이동

### 핵심 흐름
```
테이블 태블릿 초기 설정
  → SessionService.createSession()
  → SessionRepository.create()
  ← sessionId, expiresAt 반환

테이블 이용 완료
  → SessionService.endSession()
  → OrderRepository.moveOrdersToHistory()
  → SessionRepository.delete()
```

---

## 3. OrderService

### 목적
주문 생성, 상태 관리, 비즈니스 로직 처리

### 책임
- 주문 생성 (유효성 검증)
- **주문 총액 계산** (PBT 검증)
- 주문 상태 변경 (펜딩→준비→완료)
- 주문 삭제
- 주문을 OrderHistory로 이동
- RealtimeService를 통해 변경사항 브로드캐스트

### 의존성
- OrderRepository — 주문 데이터
- MenuRepository — 메뉴 가격 정보
- RealtimeService — SSE 브로드캐스트

### PBT (Property-Based Testing) 적용
```typescript
// 속성: 총액 계산 정확성
// ∀(items) → totalAmount = SUM(item.price × item.quantity)

function calculateTotal(items: OrderItem[]): number {
  return items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0)
}

// PBT 검증 케이스 생성
// price: 0 ~ 999,999
// quantity: 1 ~ 99
```

### 핵심 흐름
```
POST /api/orders (고객이 주문 확정)
  → OrderService.createOrder()
  → validateItems() ← 아이템 존재 여부 확인
  → calculateTotal() ← PBT 검증된 계산
  → OrderRepository.create()
  → RealtimeService.broadcastOrderCreated()
  ← orderId, 주문번호 반환

PATCH /api/orders/:orderId/status (관리자가 상태 변경)
  → OrderService.updateOrderStatus()
  → validateStatusTransition() ← PBT: pending→preparing→completed만 가능
  → OrderRepository.update()
  → RealtimeService.broadcastStatusChanged()
```

---

## 4. MenuService

### 목적
메뉴 정보 관리 (CRUD), 카테고리 조회

### 책임
- 메뉴 조회 (전체, 카테고리별)
- 메뉴 등록 (검증)
- 메뉴 수정
- 메뉴 삭제
- 메뉴 노출 순서 조정
- 메뉴 데이터 검증

### 의존성
- MenuRepository — 메뉴 데이터
- RealtimeService — 메뉴 변경 브로드캐스트

### 검증 규칙
- 메뉴명: 1-100자
- 가격: 0-999,999 (정수)
- 설명: 1-500자
- 이미지 URL: 유효한 URL 형식
- 카테고리: 필수

### 핵심 흐름
```
POST /api/admin/menus (메뉴 등록)
  → MenuService.createMenu()
  → validateMenuData() ← 필드 검증
  → MenuRepository.create()
  → RealtimeService.broadcastMenuUpdate()
  ← menuId 반환

PUT /api/admin/menus/:menuId (메뉴 수정)
  → MenuService.updateMenu()
  → validateMenuData()
  → MenuRepository.update()
  → RealtimeService.broadcastMenuUpdate()

GET /api/menus?category=음료
  → MenuService.getMenusByCategory()
  → MenuRepository.findByCategory()
  ← Menu[] 반환
```

---

## 5. TableService

### 목적
테이블 설정, 세션 관리, 과거 내역 조회

### 책임
- 테이블 초기 설정 (설정 정보 저장, 세션 생성)
- 테이블 이용 완료 처리 (주문→OrderHistory 이동, 상태 리셋)
- 테이블 과거 주문 내역 조회
- 테이블 현재 상태 조회

### 의존성
- SessionService — 세션 생성/종료
- OrderService — 주문 이동
- OrderRepository — 주문 조회
- RealtimeService — 상태 변경 브로드캐스트

### 트랜잭션 요구사항 (Resiliency)
```
테이블 이용 완료 (Atomicity 필수)
  1. 현재 sessionId의 모든 Order 조회
  2. 각 Order를 OrderHistory로 이동 (INSERT)
  3. 현재 Order 삭제 (DELETE)
  4. Table의 totalAmount = 0으로 리셋 (UPDATE)
  5. 모든 작업이 성공하면 COMMIT
  6. 하나라도 실패하면 ROLLBACK
```

### 핵심 흐름
```
POST /api/admin/tables/setup (테이블 초기 설정)
  → TableService.setupTable()
  → TableRepository.create()
  → SessionService.createSession()
  ← tableId, sessionId 반환

PATCH /api/admin/tables/:tableId/complete (이용 완료)
  → TableService.completeTableSession()
  → BEGIN TRANSACTION
  → OrderRepository.moveOrdersToHistory()
  → TableRepository.resetTableState()
  → COMMIT
  → RealtimeService.broadcastTableCompleted()

GET /api/admin/tables/:tableId/history?start=...&end=...
  → TableService.getTableOrderHistory()
  → OrderRepository.findHistoryByTableId(dateRange)
  ← HistoricalOrder[] 반환 (시간 역순)
```

---

## 6. RealtimeService

### 목적
Server-Sent Events (SSE) 연결 관리 및 실시간 브로드캐스트

### 책임
- SSE 클라이언트 등록/제거
- 주문/테이블 변경사항을 구독자에게 브로드캐스트
- 연결 오류 처리
- 연결 끊김 시 자동 재연결 로직 제공

### 의존성
- Express Response 객체 (SSE 스트림)
- 이벤트 이미터 (EventEmitter)

### SSE 이벤트 타입
```typescript
type SSEEventType = 
  | 'order-created'      // 신규 주문
  | 'status-changed'     // 주문 상태 변경
  | 'order-deleted'      // 주문 삭제
  | 'menu-updated'       // 메뉴 변경
  | 'table-completed'    // 테이블 이용 완료

interface SSEEvent {
  type: SSEEventType
  data: {
    orderId?: string
    status?: string
    tableId?: string
    menuId?: string
    timestamp: Date
  }
}
```

### 복원력 (Resiliency)
- **재연결 로직**: 클라이언트가 자동으로 재연결 시도 (1s, 2s, 4s)
- **하트비트**: 주기적인 heartbeat 이벤트로 연결 유지
- **데이터 동기화**: 재연결 후 최신 데이터 동기화

### 핵심 흐름
```
GET /api/orders/:sessionId/stream (고객이 SSE 구독)
  → RealtimeService.addSubscriber(sessionId, response)
  → SSE 헤더 설정
  → 클라이언트 등록
  ← 연결 유지, 이벤트 수신

POST /api/orders (주문 생성 후)
  → OrderService.createOrder()
  → RealtimeService.broadcastOrderCreated(order)
  → 모든 구독자에게 'order-created' 이벤트 전송

PATCH /api/orders/:orderId/status (상태 변경 후)
  → OrderService.updateOrderStatus()
  → RealtimeService.broadcastStatusChanged(orderId, newStatus)
  → 해당 sessionId의 구독자에게 'status-changed' 이벤트 전송

연결 끊김
  → RealtimeService.removeSubscriber(sessionId)
  → 클라이언트는 자동으로 재연결 시도
  → 재연결 성공 후 최신 상태 동기화
```

---

## 서비스 간 조율 (Orchestration)

### 주문 생성 시나리오
```
1. 고객이 "주문 확정" 클릭
2. OrderController.createOrder() 호출
   → OrderService.createOrder(sessionId, items)
      → validateItems() 확인
      → calculateTotal() [PBT 검증]
      → OrderRepository.create()
      → RealtimeService.broadcastOrderCreated()
         ├─ 관리자에게 "신규 주문" 알림
         └─ 고객에게 "주문 확정" 응답
3. 고객 화면: 주문번호 표시 → 5초 후 메뉴 화면으로
4. 관리자 화면: 새 주문 빨강/주황 강조
```

### 테이블 이용 완료 시나리오
```
1. 관리자가 "이용 완료" 클릭
2. TableController.completeTableSession() 호출
   → TableService.completeTableSession(tableId)
      → SessionService.endSession()
      → OrderRepository.moveOrdersToHistory() [트랜잭션]
      → TableRepository.resetTableState()
      → RealtimeService.broadcastTableCompleted()
3. 데이터베이스 상태: 
   - OrderHistory에 주문 저장
   - Order 테이블에서 주문 삭제
   - Table의 totalAmount = 0
4. 관리자 화면: 테이블 카드 초기화
```

---

## 에러 처리 및 로깅

### 서비스 계층 에러 처리
```typescript
// 비즈니스 에러 → Service에서 throw
throw new BusinessLogicError('Order total exceeds limit')

// 데이터 접근 에러 → Repository에서 throw, Service에서 re-throw
try {
  await OrderRepository.create(orderData)
} catch (err) {
  logger.error('Failed to create order', { orderId, error: err })
  throw err
}

// 컨트롤러에서 catch → HTTP 응답 전송
try {
  const result = await OrderService.createOrder()
} catch (err) {
  res.status(400).json({ error: err.message })
}
```

### 로깅 전략
- **INFO**: 주문 생성, 상태 변경, 테이블 초기화
- **WARN**: 로그인 실패, 유효하지 않은 메뉴
- **ERROR**: 데이터베이스 오류, SSE 연결 실패

---

## 성능 최적화

- **메뉴 캐싱**: 자주 조회되는 메뉴는 메모리 캐시 (선택)
- **배치 작업**: 주문 생성 시 여러 OrderItem 한번에 저장
- **인덱싱**: sessionId, tableId, storeId에 인덱스 설정
- **쿼리 최적화**: JOIN 최소화, SELECT 칼럼 명시

---

## 보안 (Security Extension)

- **bcrypt**: 비밀번호 rounds=10
- **JWT**: HS256 또는 RS256, 16시간 만료
- **입력 검증**: 모든 사용자 입력 검증
- **인증 필수**: /api/admin/* 모든 엔드포인트
- **CORS**: 테이블릿 + 관리자 도메인만 허용

---

## 테스트 (Testing & PBT Extension)

- **단위 테스트**: 각 서비스 메서드
- **통합 테스트**: 서비스 간 상호작용
- **PBT**: 가격 계산, 상태 전환 검증
- **Mock**: Repository mock으로 서비스 단위 테스트
