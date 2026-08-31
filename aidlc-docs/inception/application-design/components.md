# Application Components

## 개요

테이블오더 서비스의 주요 컴포넌트와 각 컴포넌트의 책임을 정의합니다.

## 아키텍처 개요

```
┌─────────────────────────────────────────────────────────────┐
│                    프론트엔드 계층 (Next.js)                  │
├─────────────────────────────────────────────────────────────┤
│  고객 웹 UI          │         관리자 웹 UI                    │
│  - 로그인            │  - 인증                                │
│  - 메뉴 조회         │  - 주문 모니터링                       │
│  - 주문 관리         │  - 테이블 관리                         │
└─────────────────────────────────────────────────────────────┘
                              ↕ (API + SSE)
┌─────────────────────────────────────────────────────────────┐
│                   백엔드 계층 (Express)                       │
├─────────────────────────────────────────────────────────────┤
│  컨트롤러 계층                                               │
│  - AuthController   - OrderController  - MenuController    │
│                                                              │
│  서비스 계층                                                 │
│  - AuthService      - RealtimeService  - MenuService       │
│  - SessionService   - OrderService     - TableService      │
│                                                              │
│  저장소 계층 (Repository)                                    │
│  - UserRepository   - OrderRepository  - MenuRepository    │
│  - TableRepository  - SessionRepository                     │
└─────────────────────────────────────────────────────────────┘
                              ↕ (SQL)
┌─────────────────────────────────────────────────────────────┐
│                    데이터 계층 (SQLite)                       │
├─────────────────────────────────────────────────────────────┤
│  - Stores table     - Menus table      - Orders table       │
│  - Tables table     - OrderHistory     - Admins table       │
└─────────────────────────────────────────────────────────────┘
```

---

## 프론트엔드 컴포넌트

### 1. Customer Web UI (고객 웹 인터페이스)
**책임**: 고객이 테이블 태블릿에서 사용하는 웹 애플리케이션

**주요 기능**:
- 자동 로그인 (localStorage 기반)
- 메뉴 조회 (카테고리별)
- 장바구니 관리
- 주문 생성
- 주문 내역 조회 (SSE 실시간)

**기술**:
- Next.js (React)
- TypeScript
- localStorage (세션/장바구니 저장)
- SSE (실시간 주문 상태)

**인터페이스**:
- API 호출 (REST)
- SSE 구독

---

### 2. Admin Web UI (관리자 웹 인터페이스)
**책임**: 관리자가 주문을 모니터링하고 관리하는 웹 애플리케이션

**주요 기능**:
- 관리자 인증 (JWT)
- 실시간 주문 대시보드 (SSE)
- 주문 상태 관리
- 테이블 세션 관리
- 메뉴 관리
- 과거 주문 내역 조회

**기술**:
- Next.js (React)
- TypeScript
- JWT (인증)
- SSE (실시간 모니터링)
- localStorage (JWT 토큰)

**인터페이스**:
- API 호출 (REST)
- SSE 구독

---

## 백엔드 컴포넌트

### 1. API 컨트롤러 계층 (Express)
**책임**: HTTP 요청 처리, 요청/응답 검증, 라우팅

#### AuthController
**책임**: 인증 관련 엔드포인트

**주요 메서드**:
- `POST /api/auth/login` — 관리자 로그인
- `POST /api/auth/logout` — 로그아웃
- `GET /api/auth/verify` — 토큰 검증

**의존성**: AuthService, SessionService

---

#### OrderController
**책임**: 주문 관련 엔드포인트

**주요 메서드**:
- `POST /api/orders` — 주문 생성
- `GET /api/orders/:sessionId` — 세션 주문 조회
- `PATCH /api/orders/:orderId/status` — 주문 상태 변경
- `DELETE /api/orders/:orderId` — 주문 삭제
- `GET /api/admin/orders/stream` — SSE 실시간 스트림

**의존성**: OrderService, RealtimeService

---

#### MenuController
**책임**: 메뉴 관련 엔드포인트

**주요 메서드**:
- `GET /api/menus` — 메뉴 조회 (카테고리별)
- `POST /api/admin/menus` — 메뉴 등록
- `PUT /api/admin/menus/:menuId` — 메뉴 수정
- `DELETE /api/admin/menus/:menuId` — 메뉴 삭제
- `PATCH /api/admin/menus/:menuId/order` — 노출 순서 변경

**의존성**: MenuService

---

#### TableController
**책임**: 테이블 관련 엔드포인트

**주요 메서드**:
- `POST /api/admin/tables/setup` — 테이블 초기 설정
- `PATCH /api/admin/tables/:tableId/complete` — 이용 완료 처리
- `GET /api/admin/tables/:tableId/history` — 과거 주문 조회

**의존성**: TableService, SessionService

---

### 2. 서비스 계층
**책임**: 비즈니스 로직, 데이터 처리 오케스트레이션

#### AuthService
**책임**: 관리자 인증 및 JWT 토큰 관리

**주요 메서드**:
- `authenticate(storeId, username, password)` — 인증
- `generateToken(adminId)` — JWT 토큰 생성
- `verifyToken(token)` — 토큰 검증
- `hashPassword(password)` — bcrypt 해싱

---

#### SessionService
**책임**: 테이블 세션 라이프사이클 관리

**주요 메서드**:
- `createSession(storeId, tableId)` — 세션 생성 (16시간)
- `endSession(sessionId)` — 세션 종료 (주문 이동)
- `validateSession(sessionId)` — 세션 검증
- `getSessionOrders(sessionId)` — 현재 세션 주문 조회

---

#### OrderService
**책임**: 주문 생성, 상태 관리, 비즈니스 로직

**주요 메서드**:
- `createOrder(sessionId, items)` — 주문 생성
- `updateOrderStatus(orderId, newStatus)` — 상태 변경
- `deleteOrder(orderId)` — 주문 삭제
- `calculateTotal(items)` — 총액 계산 (PBT 검증)
- `getOrdersBySession(sessionId)` — 세션 주문 조회
- `getTableOrders(tableId)` — 테이블 현재 주문
- `moveOrdersToHistory(sessionId)` — 주문을 OrderHistory로 이동

---

#### MenuService
**책임**: 메뉴 CRUD 및 조회

**주요 메서드**:
- `getMenus(storeId, category?)` — 메뉴 조회
- `createMenu(storeId, menuData)` — 메뉴 등록
- `updateMenu(menuId, menuData)` — 메뉴 수정
- `deleteMenu(menuId)` — 메뉴 삭제
- `reorderMenus(storeId, menuOrders)` — 노출 순서 조정
- `validateMenuData(menuData)` — 메뉴 데이터 검증

---

#### TableService
**책임**: 테이블 관리 및 세션 처리

**주요 메서드**:
- `setupTable(storeId, tableNumber, password)` — 초기 설정
- `completeTableSession(tableId)` — 이용 완료
- `getTableStatus(tableId)` — 테이블 상태 조회
- `getTableOrderHistory(tableId, dateRange?)` — 과거 주문 조회

---

#### RealtimeService
**책임**: SSE 연결 관리 및 실시간 이벤트 브로드캐스트

**주요 메서드**:
- `addSubscriber(sessionId, res)` — SSE 클라이언트 등록
- `removeSubscriber(sessionId)` — 클라이언트 제거
- `broadcastOrderUpdate(orderId, newStatus)` — 주문 상태 변경 브로드캐스트
- `broadcastOrderCreated(order)` — 신규 주문 브로드캐스트
- `broadcastMenuUpdate(menuId)` — 메뉴 변경 브로드캐스트

---

### 3. 저장소 계층 (Repository Pattern)
**책임**: 데이터 접근 및 쿼리 실행

#### UserRepository
**책임**: Admin 사용자 데이터 접근

**주요 메서드**:
- `findByUsernameAndStore(username, storeId)` — 관리자 조회
- `verifyPassword(hashedPassword, inputPassword)` — 비밀번호 검증

---

#### SessionRepository
**책임**: 테이블 세션 데이터 접근

**주요 메서드**:
- `create(sessionData)` — 세션 생성
- `findById(sessionId)` — 세션 조회
- `update(sessionId, data)` — 세션 업데이트
- `delete(sessionId)` — 세션 삭제
- `findActiveByTableId(tableId)` — 활성 세션 조회

---

#### OrderRepository
**책임**: Order 데이터 접근

**주요 메서드**:
- `create(orderData)` — 주문 생성
- `findById(orderId)` — 주문 조회
- `findBySessionId(sessionId)` — 세션 주문 조회
- `update(orderId, data)` — 주문 업데이트
- `delete(orderId)` — 주문 삭제
- `findByTableId(tableId)` — 테이블 현재 주문

---

#### MenuRepository
**책임**: Menu 데이터 접근

**주요 메서드**:
- `findByStoreId(storeId)` — 매장 메뉴 조회
- `findByCategory(storeId, category)` — 카테고리별 메뉴
- `create(menuData)` — 메뉴 등록
- `update(menuId, data)` — 메뉴 수정
- `delete(menuId)` — 메뉴 삭제

---

#### TableRepository
**책임**: Table 데이터 접근

**주요 메서드**:
- `create(tableData)` — 테이블 생성
- `findById(tableId)` — 테이블 조회
- `update(tableId, data)` — 테이블 업데이트
- `findAllByStoreId(storeId)` — 매장 테이블 조회

---

## 데이터 계층

### SQLite Database
**책임**: 영구 데이터 저장소

**주요 테이블**:
- **Stores**: 매장 정보
- **Admins**: 관리자 계정
- **Tables**: 테이블 정보
- **TableSessions**: 테이블 세션 (16시간 유효)
- **Menus**: 메뉴 정보
- **Orders**: 현재 주문
- **OrderHistory**: 완료된 주문 이력

---

## 컴포넌트 간 통신 패턴

### 프론트엔드 → 백엔드
- **REST API**: 모든 CRUD 작업
- **SSE**: 실시간 업데이트 구독

### 백엔드 내부
- **의존성 주입**: 컨트롤러 → 서비스 → 저장소
- **이벤트 발행**: 상태 변경 시 RealtimeService에 브로드캐스트

### 메모리 데이터 구조 (고객 UI)
- **localStorage**: 설정(매장ID, 테이블번호, 비밀번호), 장바구니

---

## 설계 특징

✅ **계층화 아키텍처**: 명확한 관심사 분리  
✅ **Repository 패턴**: 데이터 접근 추상화  
✅ **Service 계층**: 비즈니스 로직 중앙화  
✅ **실시간 지원**: RealtimeService를 통한 SSE 관리  
✅ **보안**: AuthService + SessionService 분리  
✅ **모놀리식 MVP**: 향후 마이크로서비스 확장 가능한 구조
