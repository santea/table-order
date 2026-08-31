# Application Design Plan

## 개요

테이블오더 서비스의 고수준 컴포넌트 아키텍처를 설계합니다.  
이 계획은 컴포넌트 식별, 책임, 인터페이스, 서비스 계층, 의존성을 정의합니다.

---

## 핵심 설계 결정 질문

### 섹션 1: 컴포넌트 조직화 (Component Organization)

#### Question 1: 프론트엔드 컴포넌트 분리
고객 UI와 관리자 UI를 어떻게 조직할까요?

A) **완전 분리**: 별도의 Next.js 앱 (고객-customer/, 관리자-admin/)

B) **통합 앱**: 하나의 Next.js 앱 내에서 라우팅으로 구분 (/customer, /admin)

C) **모노레포**: 패키지 경계 분리 (packages/customer-ui, packages/admin-ui)

[Answer]: A

#### Question 2: 백엔드 컴포넌트 구조
Express 서버의 컴포넌트 계층화는 어떻게 할까요?

A) **계층형(Layered)**: Controllers → Services → Repository → Database

B) **도메인 주도(Domain-Driven)**: Domain modules (Order, Menu, Table) 각각 내부 계층 포함

C) **기능형(Feature-Based)**: 기능별 폴더 (auth/, orders/, menus/, tables/) 각각 계층 포함

[Answer]: A

#### Question 3: 데이터베이스 계층
SQLite 데이터 접근은 어떻게 할까요?

A) **직접 쿼리**: Express에서 직접 sqlite3 라이브러리 사용

B) **ORM**: Sequelize, TypeORM 같은 ORM 사용

C) **쿼리 빌더**: knex.js 같은 쿼리 빌더 사용

[Answer]: A

---

### 섹션 2: 서비스 계층 설계 (Service Layer Design)

#### Question 4: 서비스 조직화
비즈니스 로직 서비스 계층의 구조는?

A) **모놀리식 서비스**: 하나의 통합 BusinessService 클래스

B) **단일 책임**: OrderService, MenuService, TableService, AuthService 등 분리

C) **도메인 서비스**: 도메인별 내부 서비스 + API 서비스 분리

[Answer]: A

#### Question 5: 실시간 업데이트 처리 (SSE)
SSE 구현은 어디에 위치할까요?

A) **별도 서비스**: RealtimeService (SSE 구독 관리, 브로드캐스트)

B) **컨트롤러 내부**: SSE 엔드포인트가 컨트롤러에서 직접 처리

C) **미들웨어**: 미들웨어가 SSE 연결 관리, 서비스가 이벤트 발행

[Answer]: A

#### Question 6: 인증/세션 관리
JWT 토큰 및 테이블 세션 관리는 어디서?

A) **별도 서비스**: AuthService (JWT 발급/검증) + SessionService (테이블 세션)

B) **미들웨어**: 미들웨어가 토큰 검증, 컨트롤러가 세션 관리

C) **통합**: 하나의 AuthSessionService가 모두 처리

[Answer]: A

---

### 섹션 3: 컴포넌트 의존성 (Component Dependencies)

#### Question 7: 프론트엔드 ↔ 백엔드 통신
프론트엔드-백엔드 간 데이터 계약은?

A) **느슨한 결합**: 프론트엔드가 API 응답을 유연하게 처리 (선택적 필드)

B) **강한 계약**: TypeScript 공유 타입으로 엄격한 계약

C) **중간**: 핵심 필드는 필수, 확장 필드는 선택적

[Answer]: A

#### Question 8: 고객 UI ↔ 관리자 UI 공유
두 UI 간 공유 컴포넌트는?

A) **완전 독립**: 각 UI가 자체 컴포넌트 유지

B) **공유 라이브러리**: 공통 UI 컴포넌트 (Button, Input, Modal 등) 라이브러리

C) **공유 + 특화**: 기본 컴포넌트는 공유, 도메인 특화 컴포넌트는 독립

[Answer]: A

---

### 섹션 4: 외부 의존성 (External Dependencies)

#### Question 9: 에러 처리 및 로깅
에러와 로그는 어디서 처리할까요?

A) **각 계층**: 각 계층(Controller, Service, Repository)이 자체 에러 처리

B) **중앙화**: 에러 핸들링 미들웨어 + 로깅 서비스 중앙 집중

C) **혼합**: 비즈니스 에러는 Service에서, 기술 에러는 미들웨어에서

[Answer]: A

#### Question 10: 캐싱 전략
메뉴 데이터 캐싱은 필요할까요?

A) **필요**: 메모리 캐싱 (node-cache 또는 Redis 같은) 사용

B) **불필요**: 매번 DB 조회 (SQLite가 빠르므로 MVP에서는 불필요)

C) **선택적**: 관리자 UI 로드 시만 캐싱, 고객 UI는 매번 조회

[Answer]: A

---

### 섹션 5: 설계 패턴 (Design Patterns)

#### Question 11: 아키텍처 패턴
전체 애플리케이션 아키텍처 패턴은?

A) **MVC**: Model-View-Controller (Express + React 조합)

B) **MVVM**: Model-View-ViewModel (주로 프론트엔드)

C) **도메인 주도(DDD)**: 도메인 계층 중심 아키텍처

[Answer]: A

#### Question 12: 상태 관리 (Frontend)
고객/관리자 UI의 상태 관리는?

A) **React Context**: Context API + useReducer

B) **Zustand**: 경량 상태 관리 라이브러리

C) **Redux**: 복잡한 상태 관리

[Answer]: A

---

### 섹션 6: 컴포넌트 경계 (Component Boundaries)

#### Question 13: 주요 컴포넌트 식별
가장 중요한 컴포넌트 경계는? (복수 선택 가능)

A) 고객 웹 UI / 관리자 웹 UI (프론트엔드 분리)

B) API 서버 / SSE 실시간 서버 (백엔드 분리)

C) 데이터 계층 (Repository/ORM)

D) 도메인 계층 (Order, Menu, Table, etc.)

[Answer]: A

#### Question 14: 마이크로서비스 고려
현재 마이크로서비스 필요할까요?

A) **필요**: 고객-관리자-백엔드를 별도 마이크로서비스로

B) **불필요**: 모놀리식 아키텍처 (MVP)

C) **향후**: 현재는 모놀리식, 향후 필요 시 분리

[Answer]: B

---

## PART 2: 설계 아티팩트 생성 (Design Generation)

### 생성 체크리스트

다음 질문들에 모두 답변한 후, 아래 단계를 실행합니다:

- [ ] Step 1: 컴포넌트 식별 및 책임 정의 (components.md)
- [ ] Step 2: 컴포넌트 메서드 및 인터페이스 정의 (component-methods.md)
- [ ] Step 3: 서비스 계층 설계 (services.md)
- [ ] Step 4: 컴포넌트 의존성 매트릭스 (component-dependency.md)
- [ ] Step 5: 통합 설계 문서 (application-design.md)
- [ ] Step 6: 설계 완성도 검증
- [ ] Step 7: 사용자 승인 대기

---

## 다음 단계

1. **모든 질문에 [Answer]: 태그로 답변 입력**
2. **"승인" 또는 "설계 계획 완료"라고 알려주기**
3. **모호한 답변 검토 후 아티팩트 생성**
4. **최종 승인 대기**
