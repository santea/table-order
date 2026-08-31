# Integration Contract

## 개요

4개 단위의 개발팀이 이 계약을 기준으로 병렬 개발합니다. 모든 API, 데이터 모델, 이벤트는 이 문서에서 정의한 스펙을 준수해야 합니다.

**수정 정책**: 변경 사항은 반드시 모든 팀에 공지하고 동의 후 진행

---

## 1. 공유 데이터 모델 (Shared Domain Models)

### 1.1 Store (매장)
```typescript
interface Store {
  storeId: string          // UUID
  name: string             // 매장명
  createdAt: string        // ISO 8601
}
```

### 1.2 Admin (관리자)
```typescript
interface Admin {
  adminId: string          // UUID
  storeId: string          // FK to Store
  username: string
  passwordHash: string     // bcrypt
  createdAt: string        // ISO 8601
}
```

### 1.3 Table (테이블)
```typescript
interface Table {
  tableId: string          // UUID
  storeId: string          // FK to Store
  tableNumber: number      // 1-999
  passwordHash: string     // bcrypt (테이블 비밀번호)
  currentSessionId: string | null  // FK to TableSession
  currentTotalAmount: number       // 0 ~ 999999
  createdAt: string        // ISO 8601
}
```

### 1.4 TableSession (테이블 세션)
```typescript
interface TableSession {
  sessionId: string        // UUID
  tableId: string          // FK to Table
  storeId: string          // FK to Store
  createdAt: string        // ISO 8601
  expiresAt: string        // ISO 8601 (생성 + 16시간)
}
```

### 1.5 Menu (메뉴)
```typescript
interface Menu {
  menuId: string           // UUID
  storeId: string          // FK to Store
  name: string             // 메뉴명
  price: number            // 0 ~ 999999 (정수, 원단위)
  description: string      // 설명
  imageUrl: string         // 외부 URL
  category: string         // 카테고리
  displayOrder: number     // 노출 순서 (0부터 시작)
  createdAt: string        // ISO 8601
}
```

### 1.6 Order (주문)
```typescript
interface Order {
  orderId: string          // UUID
  sessionId: string        // FK to TableSession
  tableId: string          // FK to Table
  storeId: string          // FK to Store
  items: OrderItem[]        // 주문 항목 배열
  totalAmount: number      // SUM(item.price × item.quantity)
  status: OrderStatus      // 'pending' | 'preparing' | 'completed'
  createdAt: string        // ISO 8601
  updatedAt: string        // ISO 8601
}

type OrderStatus = 'pending' | 'preparing' | 'completed'
```

### 1.7 OrderItem (주문 항목)
```typescript
interface OrderItem {
  menuId: string           // FK to Menu
  menuName: string         // 메뉴명 (스냅샷)
  quantity: number         // 1 ~ 99
  unitPrice: number        // 메뉴 가격 (스냅샷)
  subtotal: number         // unitPrice × quantity
}
```

### 1.8 OrderHistory (완료된 주문)
```typescript
interface OrderHistory {
  orderId: string          // FK to Order (삭제된 주문)
  sessionId: string        // FK to TableSession (종료된 세션)
  tableId: string          // FK to Table
  storeId: string          // FK to Store
  items: OrderItem[]
  totalAmount: number
  createdAt: string        // 원본 주문 생성일
  completedAt: string      // 테이블 이용 완료일 (ISO 8601)
}
```

---

## 2. REST API 엔드포인트 (Backend → Frontend)

### 2.1 인증 (Authentication)

#### POST /api/auth/login
**용도**: 관리자 로그인

**Request**:
```json
{
  "storeId": "store-123",
  "username": "admin",
  "password": "password123"
}
```

**Response (200)**:
```json
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "expiresIn": 57600,
  "adminId": "admin-456"
}
```

**Response (401)**:
```json
{
  "error": "Invalid credentials"
}
```

---

#### POST /api/auth/logout
**용도**: 로그아웃 (선택, 클라이언트에서 토큰 삭제만 해도 됨)

**Headers**: `Authorization: Bearer <token>`

---

### 2.2 메뉴 (Menu)

#### GET /api/menus?storeId=<storeId>&category=<category>
**용도**: 메뉴 조회 (고객 UI)

**Query Params**:
- `storeId` (required)
- `category` (optional)

**Response (200)**:
```json
{
  "menus": [
    {
      "menuId": "menu-1",
      "name": "떡볶이",
      "price": 5000,
      "description": "맛있는 떡볶이",
      "imageUrl": "https://...",
      "category": "분식",
      "displayOrder": 0
    }
  ]
}
```

#### POST /api/admin/menus
**용도**: 메뉴 등록

**Headers**: `Authorization: Bearer <token>`

**Request**:
```json
{
  "storeId": "store-123",
  "name": "김밥",
  "price": 4000,
  "description": "맛있는 김밥",
  "imageUrl": "https://...",
  "category": "분식"
}
```

**Response (201)**:
```json
{
  "menuId": "menu-2",
  "name": "김밥",
  "price": 4000,
  "displayOrder": 1,
  "createdAt": "2026-08-31T12:00:00Z"
}
```

#### PUT /api/admin/menus/:menuId
**용도**: 메뉴 수정

**Headers**: `Authorization: Bearer <token>`

**Response (200)**: 수정된 Menu 객체

#### DELETE /api/admin/menus/:menuId
**용도**: 메뉴 삭제

**Headers**: `Authorization: Bearer <token>`

**Response (204)**: 없음

---

### 2.3 주문 (Order)

#### POST /api/orders
**용도**: 주문 생성 (고객 UI)

**Request**:
```json
{
  "sessionId": "session-789",
  "items": [
    {
      "menuId": "menu-1",
      "quantity": 2
    }
  ]
}
```

**Response (201)**:
```json
{
  "orderId": "order-100",
  "tableId": "table-5",
  "sessionId": "session-789",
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
  "createdAt": "2026-08-31T12:30:00Z"
}
```

#### GET /api/orders/:sessionId
**용도**: 세션의 현재 주문 조회 (고객 UI)

**Response (200)**:
```json
{
  "orders": [
    {
      "orderId": "order-100",
      "items": [...],
      "totalAmount": 10000,
      "status": "pending",
      "createdAt": "2026-08-31T12:30:00Z"
    }
  ]
}
```

#### PATCH /api/orders/:orderId/status
**용도**: 주문 상태 변경 (관리자 UI)

**Headers**: `Authorization: Bearer <token>`

**Request**:
```json
{
  "status": "preparing"
}
```

**Response (200)**: 업데이트된 Order 객체

#### DELETE /api/orders/:orderId
**용도**: 주문 삭제 (관리자 UI)

**Headers**: `Authorization: Bearer <token>`

**Response (204)**: 없음

---

### 2.4 테이블 (Table)

#### POST /api/admin/tables/setup
**용도**: 테이블 초기 설정

**Headers**: `Authorization: Bearer <token>`

**Request**:
```json
{
  "storeId": "store-123",
  "tableNumber": 5,
  "password": "1234"
}
```

**Response (201)**:
```json
{
  "tableId": "table-5",
  "sessionId": "session-789",
  "expiresAt": "2026-09-01T12:30:00Z"
}
```

#### PATCH /api/admin/tables/:tableId/complete
**용도**: 테이블 이용 완료 (주문 → OrderHistory 이동)

**Headers**: `Authorization: Bearer <token>`

**Response (200)**:
```json
{
  "message": "Table session completed",
  "tableId": "table-5",
  "completedAt": "2026-08-31T14:00:00Z"
}
```

#### GET /api/admin/tables/:tableId/history?start=<date>&end=<date>
**용도**: 테이블 과거 주문 조회

**Headers**: `Authorization: Bearer <token>`

**Query Params**:
- `start` (optional, ISO 8601)
- `end` (optional, ISO 8601)

**Response (200)**:
```json
{
  "orders": [
    {
      "orderId": "order-100",
      "items": [...],
      "totalAmount": 10000,
      "createdAt": "2026-08-31T12:30:00Z",
      "completedAt": "2026-08-31T14:00:00Z"
    }
  ]
}
```

---

## 3. SSE (Server-Sent Events) 이벤트

### 3.1 고객 SSE Stream
**Endpoint**: `GET /api/orders/:sessionId/stream`

**용도**: 고객이 자신의 주문 상태를 실시간으로 조회

**연결**: 고객 UI가 세션 진입 시 자동 구독

**이벤트 타입**:

#### order-created
새 주문이 생성됨
```json
{
  "type": "order-created",
  "data": {
    "orderId": "order-100",
    "status": "pending",
    "totalAmount": 10000,
    "createdAt": "2026-08-31T12:30:00Z"
  }
}
```

#### status-changed
주문 상태 변경
```json
{
  "type": "status-changed",
  "data": {
    "orderId": "order-100",
    "status": "preparing",
    "updatedAt": "2026-08-31T12:35:00Z"
  }
}
```

#### order-deleted
주문 삭제됨
```json
{
  "type": "order-deleted",
  "data": {
    "orderId": "order-100",
    "deletedAt": "2026-08-31T12:40:00Z"
  }
}
```

---

### 3.2 관리자 SSE Stream
**Endpoint**: `GET /api/admin/orders/stream`

**용도**: 관리자가 전체 주문을 실시간으로 모니터링

**Headers**: `Authorization: Bearer <token>`

**연결**: 관리자 UI가 대시보드 진입 시 자동 구독

**이벤트 타입**:

#### order-created
```json
{
  "type": "order-created",
  "data": {
    "orderId": "order-100",
    "tableId": "table-5",
    "tableNumber": 5,
    "items": [...],
    "totalAmount": 10000,
    "status": "pending",
    "createdAt": "2026-08-31T12:30:00Z"
  }
}
```

#### status-changed
```json
{
  "type": "status-changed",
  "data": {
    "orderId": "order-100",
    "tableId": "table-5",
    "status": "preparing",
    "updatedAt": "2026-08-31T12:35:00Z"
  }
}
```

#### order-deleted
```json
{
  "type": "order-deleted",
  "data": {
    "orderId": "order-100",
    "tableId": "table-5",
    "deletedAt": "2026-08-31T12:40:00Z"
  }
}
```

#### menu-updated
```json
{
  "type": "menu-updated",
  "data": {
    "menuId": "menu-1",
    "name": "떡볶이",
    "price": 5500,
    "updatedAt": "2026-08-31T13:00:00Z"
  }
}
```

---

## 4. 에러 처리 (Error Response)

### 공통 에러 포맷
```json
{
  "error": "Error message",
  "code": "ERROR_CODE",
  "details": {}
}
```

### 공통 HTTP 상태 코드
| 코드 | 의미 | 예시 |
|------|------|------|
| 200 | 성공 | 조회, 수정 완료 |
| 201 | 생성됨 | 주문/메뉴 생성 완료 |
| 204 | 삭제됨 | 주문/메뉴 삭제 완료 |
| 400 | 잘못된 요청 | 필드 검증 실패 |
| 401 | 인증 실패 | JWT 토큰 없음/만료 |
| 404 | 찾을 수 없음 | 주문/메뉴/테이블 없음 |
| 500 | 서버 에러 | DB 오류 등 |

### 공통 에러 코드
```
INVALID_CREDENTIALS — 로그인 실패
INVALID_TOKEN — JWT 토큰 유효하지 않음
SESSION_EXPIRED — 세션 만료
INVALID_ORDER_STATUS — 잘못된 주문 상태
MENU_NOT_FOUND — 메뉴 없음
ORDER_NOT_FOUND — 주문 없음
TABLE_NOT_FOUND — 테이블 없음
INSUFFICIENT_PERMISSION — 권한 없음
INTERNAL_SERVER_ERROR — 서버 에러
```

---

## 5. 인증 & 토큰 (Authentication)

### JWT 토큰 포맷
```typescript
interface JWTPayload {
  adminId: string
  storeId: string
  iat: number           // 발급 시간 (Unix timestamp)
  exp: number           // 만료 시간 (iat + 57600초)
}

// 알고리즘: HS256
// 비밀키: 환경변수 JWT_SECRET
```

### 요청 헤더
```
Authorization: Bearer <token>
Content-Type: application/json
```

---

## 6. 데이터 유효성 규칙

### 필드별 검증
| 필드 | 타입 | 범위 | 규칙 |
|------|------|------|------|
| storeId | UUID | - | 필수 |
| tableNumber | number | 1-999 | 필수 |
| password | string | 4-50자 | bcrypt 해싱 |
| menuName | string | 1-100자 | 필수 |
| price | number | 0-999999 | 정수, 필수 |
| quantity | number | 1-99 | 필수 |
| displayOrder | number | 0+ | 자동 설정 |
| sessionId | UUID | - | 16시간 유효기간 |

---

## 7. 데이터 소유권 & 격리

### 매장별 격리
- 모든 데이터는 `storeId`로 그룹화
- 한 매장의 데이터는 다른 매장에서 접근 불가
- API에서 `storeId` 검증 필수

### 세션별 격리
- 고객 SSE는 자신의 `sessionId`만 구독
- 관리자 SSE는 `storeId` 범위 내 모든 주문 조회

---

## 8. 성능 & 신뢰성 요구사항

### SLA
- API 응답 시간: < 500ms
- SSE 업데이트 지연: < 2초
- 연결 끊김 시 자동 재연결 (지수 백오프: 1s, 2s, 4s)

### 트랜잭션 보장
- 주문 생성: 원자성 보장 (모든 OrderItem과 함께)
- 테이블 완료: 주문 이동 + 상태 리셋 원자성 보장

---

## 9. 변경 관리

### 변경 요청 프로세스
1. **제안**: PR 또는 이슈에서 변경사항 제안
2. **리뷰**: 모든 팀 (Unit 1, 2, 3, 4)이 리뷰
3. **승인**: 팀 리드 승인 후 반영
4. **공지**: 모든 팀에 변경 공지

### 버전 관리
- 버전: v1.0 (초기)
- 변경 시: v1.1, v1.2, ... (패치)
- Breaking change: v2.0

---

## 10. 통합 테스트 체크리스트

모든 단위 개발 완료 후 실행:

- [ ] 고객 로그인 & 메뉴 조회
- [ ] 주문 생성 & 실시간 상태 업데이트
- [ ] 관리자 로그인 & 대시보드 모니터링
- [ ] SSE 연결 끊김 시 자동 재연결
- [ ] 테이블 이용 완료 & OrderHistory 저장
- [ ] 메뉴 수정 & 실시간 반영
- [ ] 에러 처리 & 유효성 검증
- [ ] 성능 테스트 (응답 시간, SSE 지연)

---

## 참고

이 Integration Contract는 **모든 단위 개발의 기준**입니다. 변경 사항이 생기면 반드시 다른 팀에 공지하고 함께 승인 후 진행하세요.

**마지막 업데이트**: 2026-08-31  
**버전**: 1.0
