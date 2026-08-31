# Application Design Summary

## 개요

테이블오더 서비스의 완전한 애플리케이션 설계 문서입니다. 이 문서는 고수준의 컴포넌트 구조, 책임, 인터페이스, 의존성을 정의합니다.

---

## 아키텍처 패턴

### 패턴: MVC (Model-View-Controller)

**프론트엔드**: 
- Model: React State (Context API)
- View: React Components (Next.js)
- Controller: 컴포넌트 로직

**백엔드**:
- Model: Domain Models (Order, Menu, Table)
- View: JSON API Response
- Controller: Express Route Handlers

**데이터**:
- Repository Pattern: 데이터 접근 추상화
- SQLite: 영구 저장소

---

## 주요 설계 결정

### 1. 프론트엔드 분리 (완전 분리)
- **고객 UI**: 별도의 Next.js 앱 (customer/)
- **관리자 UI**: 별도의 Next.js 앱 (admin/)
- **이점**: 독립적 배포, 명확한 책임 분리
- **단점**: 초기 설정 복잡도 증가

### 2. 백엔드 계층화 (Layered Architecture)
```
Request
  ↓
Controllers (HTTP 처리)
  ↓
Services (비즈니스 로직)
  ↓
Repositories (데이터 접근)
  ↓
Database (SQLite)
  ↑
Response
```

### 3. 서비스 조직화 (모놀리식)
- **현재**: 하나의 Express 서버에 모든 서비스 포함
- **향후**: 마이크로서비스로 확장 가능 (명확한 서비스 경계)

### 4. 데이터베이스 접근 (직접 쿼리)
- **방식**: sqlite3 라이브러리 직접 사용
- **이점**: 학습곡선 낮음, ORM 없이 가볍고 빠름
- **단점**: SQL 작성 직접 필요

### 5. 실시간 구현 (별도 RealtimeService)
- **SSE (Server-Sent Events)**: 서버 → 클라이언트 실시간 업데이트
- **RealtimeService**: SSE 연결/이벤트 관리 중앙화
- **이점**: 서비스 간 느슨한 결합

### 6. 인증 & 세션 (별도 서비스)
- **AuthService**: JWT 토큰 (관리자)
- **SessionService**: 테이블 세션 (고객)
- **분리 이유**: 서로 다른 생명주기와 검증 방식

### 7. 상태 관리 (React Context)
- **고객 UI**: Context API + useReducer
- **관리자 UI**: Context API + useReducer
- **이점**: 추가 라이브러리 불필요, 번들 크기 최소

### 8. UI 컴포넌트 (완전 독립)
- **공유 없음**: 고객/관리자 UI가 독립적 컴포넌트 유지
- **이점**: 각 UI가 자신의 요구에 최적화 가능

---

## 컴포넌트 구조

### 프론트엔드 계층

#### Customer Web UI
**책임**: 고객의 주문 경험 제공

**주요 화면**:
1. 자동 로그인 (설정된 테이블 정보로)
2. 메뉴 조회 (카테고리별)
3. 장바구니 관리
4. 주문 확인 및 생성
5. 주문 내역 조회 (실시간 상태 업데이트)

**기술**:
- Next.js + React
- TypeScript
- localStorage (세션/장바구니)
- SSE (실시간 주문 상태)

**핵심 API**:
- GET /api/menus (카테고리별)
- POST /api/orders (주문 생성)
- GET /api/orders/:sessionId (현재 주문)
- GET /api/orders/:sessionId/stream (SSE)

---

#### Admin Web UI
**책임**: 매장 운영 및 주문 관리

**주요 화면**:
1. 로그인 (JWT)
2. 실시간 주문 대시보드 (SSE)
3. 주문 상태 관리
4. 테이블 관리 (초기 설정, 이용 완료, 과거 내역)
5. 메뉴 관리 (CRUD)

**기술**:
- Next.js + React
- TypeScript
- JWT (인증)
- SSE (실시간 모니터링)

**핵심 API**:
- POST /api/auth/login
- GET /api/admin/orders/stream (SSE)
- PATCH /api/orders/:orderId/status
- POST /api/admin/tables/setup
- CRUD /api/admin/menus

---

### 백엔드 계층

#### Controller 계층
**책임**: HTTP 요청 처리, 검증, 응답

**주요 컨트롤러**:
- `AuthController`: 로그인/검증
- `OrderController`: 주문 CRUD + SSE
- `MenuController`: 메뉴 CRUD
- `TableController`: 테이블 관리

**역할**:
1. 요청 검증
2. Service 호출
3. 응답 포맷팅
4. 에러 처리

---

#### Service 계층
**책임**: 비즈니스 로직, 데이터 오케스트레이션

**주요 서비스**:

1. **AuthService**
   - JWT 토큰 생성/검증
   - bcrypt 비밀번호 해싱
   - 로그인 시도 제한

2. **SessionService**
   - 테이블 세션 생성 (16시간)
   - 세션 검증/종료
   - 주문 이동 (OrderHistory)

3. **OrderService**
   - 주문 생성/상태 변경/삭제
   - **총액 계산** (PBT 검증)
   - 상태 전환 검증 (PBT)
   - RealtimeService에 이벤트 발행

4. **MenuService**
   - 메뉴 조회/등록/수정/삭제
   - 데이터 검증
   - 노출 순서 조정

5. **TableService**
   - 테이블 초기 설정
   - 이용 완료 처리 (트랜잭션)
   - 과거 주문 조회

6. **RealtimeService**
   - SSE 연결 관리
   - 이벤트 브로드캐스트
   - 자동 재연결 지원

---

#### Repository 계층
**책임**: 데이터 접근, SQL 실행

**주요 저장소**:
- `UserRepository`: Admin 데이터
- `SessionRepository`: 테이블 세션
- `OrderRepository`: 주문
- `MenuRepository`: 메뉴
- `TableRepository`: 테이블

**역할**:
1. SQL 작성 & 실행
2. 데이터 변환
3. 트랜잭션 관리

---

### 데이터 계층

#### SQLite Database
**역할**: 영구 데이터 저장

**주요 테이블**:

| 테이블 | 용도 |
|--------|------|
| Stores | 매장 정보 |
| Admins | 관리자 계정 |
| Tables | 테이블 정보 |
| TableSessions | 테이블 세션 (16시간) |
| Menus | 메뉴 정보 |
| Orders | 현재 주문 |
| OrderHistory | 완료된 주문 이력 |

---

## 통신 흐름

### 1. 고객 주문 흐름
```
고객 UI (메뉴 선택)
  ↓ POST /api/orders { items: [...] }
OrderController.createOrder()
  ↓
OrderService.createOrder()
  - 아이템 검증
  - 총액 계산 [PBT 검증]
  - OrderRepository.create()
  - RealtimeService.broadcastOrderCreated()
  ↓
Database (Order 저장)
  ↓
✓ 고객 UI: "주문번호 XXXX" 표시 → 5초 후 메뉴 화면
✓ 관리자 UI: SSE "신규 주문" 강조 표시
```

### 2. 관리자 주문 상태 관리
```
관리자 UI (주문 상태 변경)
  ↓ PATCH /api/orders/123/status { status: 'preparing' }
OrderController.updateOrderStatus()
  ↓
OrderService.updateOrderStatus()
  - 상태 전환 검증 [PBT: pending→preparing→completed만]
  - OrderRepository.update()
  - RealtimeService.broadcastStatusChanged()
  ↓
Database (Order 업데이트)
  ↓
✓ 관리자 UI: 상태 즉시 변경
✓ 고객 UI: SSE로 실시간 상태 업데이트
```

### 3. 테이블 이용 완료 흐름
```
관리자 UI (이용 완료)
  ↓ PATCH /api/admin/tables/123/complete
TableController.completeTableSession()
  ↓
TableService.completeTableSession()
  - SessionService.endSession()
  - BEGIN TRANSACTION
  - OrderRepository.moveOrdersToHistory()
  - TableRepository.resetTableState()
  - COMMIT
  ↓
Database (트랜잭션 커밋)
  ↓
✓ Order → OrderHistory 이동
✓ Table.totalAmount = 0 리셋
✓ 새 고객이 테이블 사용 가능
```

---

## 보안 설계 (Security Extension)

| 항목 | 구현 |
|------|------|
| **비밀번호** | bcrypt (rounds=10) |
| **인증** | JWT (16시간 만료) |
| **테이블 비밀번호** | bcrypt 해싱 저장 |
| **세션** | 16시간 자동 만료 |
| **로그인 시도** | 3회 실패 후 5분 잠금 |
| **CORS** | 테이블릿 + 관리자 도메인만 |
| **입력 검증** | 모든 사용자 입력 검증 |

---

## 성능 설계 (Performance)

| 목표 | 값 |
|-----|-----|
| 메뉴 조회 | < 500ms |
| 주문 생성 | < 500ms |
| SSE 업데이트 | < 2초 |
| API 응답 | < 500ms |

**최적화 전략**:
- 필요한 칼럼만 SELECT
- JOIN 최소화
- sessionId, tableId, storeId 인덱싱
- SSE 지수 백오프 재연결

---

## 테스트 설계 (Testing Extensions)

### 단위 테스트
- 각 서비스 메서드 (OrderService, MenuService 등)
- Mock Repository 사용

### 통합 테스트
- 서비스 간 상호작용
- Controller → Service → Repository

### PBT (Property-Based Testing)
- **주문 총액 계산**: ∀(items) → total = SUM(price × qty)
- **상태 전환**: pending→preparing→completed만 유효

### E2E 테스트
- 고객 주문 전체 흐름
- 관리자 관리 전체 흐름

---

## 복원력 설계 (Resiliency Extension)

| 시나리오 | 대응 |
|---------|------|
| SSE 연결 끊김 | 자동 재연결 (1s, 2s, 4s) |
| 주문 생성 실패 | 롤백, 에러 메시지 |
| 테이블 이용 완료 실패 | 트랜잭션 롤백 |
| 데이터베이스 연결 실패 | 재시도 + 에러 로깅 |

---

## 단위 및 배포 전략

### 개발 순서
1. **Unit 4**: Database 스키마 설계 (의존성 없음)
2. **Unit 3**: Backend API 서버 (DB 기반)
3. **Unit 1 & 2** (병렬): Customer UI & Admin UI (API Mock 가능)

### 병렬 개발
- Unit 1 & Unit 2는 Unit 3 완료 전에 Mock API로 개발 가능
- 각 Unit 간 느슨한 결합으로 독립적 개발 가능

---

## 향후 확장 고려사항

### 마이크로서비스로의 확장
```
현재 (모놀리식):
Express 서버 (모든 서비스)
  ├─ AuthService
  ├─ OrderService
  ├─ MenuService
  └─ TableService

향후 가능:
┌─────────────────────────────┐
│ API Gateway                 │
├─────────────────────────────┤
│ AuthService │ OrderService  │
│ MenuService │ TableService  │
└─────────────────────────────┘
```

### 서비스 경계
현재 설계는 서비스 경계가 명확하여 마이크로서비스로 분리 용이:
- OrderService → Order Microservice
- MenuService → Menu Microservice
- TableService → Table Microservice
- RealtimeService → Notification Microservice

---

## 설계 검증 체크리스트

✅ **컴포넌트 책임**: 명확하고 단일
✅ **의존성**: 단방향, 순환 없음
✅ **느슨한 결합**: RealtimeService를 통한 이벤트 기반
✅ **응집력**: 각 서비스가 관련 기능만 포함
✅ **테스트 용이**: Mock 가능한 구조
✅ **확장성**: 마이크로서비스로 분리 가능
✅ **보안**: bcrypt, JWT, 입력 검증
✅ **성능**: 인덱싱, 쿼리 최적화
✅ **복원력**: 트랜잭션, 재연결 로직

---

## 다음 단계

이 Application Design은 **Units Generation** 단계에서 4개 단위로 분해되어 각각:
- **Functional Design** (비즈니스 로직 상세)
- **NFR Requirements** (보안, 성능, 복원력)
- **NFR Design** (기술 패턴)
- **Code Generation** (구현)

을 거칩니다.

---

## 참고 문서

- `components.md` — 컴포넌트별 책임 및 인터페이스
- `component-methods.md` — 메서드 시그니처 및 데이터 타입
- `services.md` — 서비스 계층 설계 및 오케스트레이션
- `component-dependency.md` — 의존성 행렬 및 데이터 흐름
