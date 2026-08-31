# 실행 계획 (Execution Plan)

## 개요

테이블오더 서비스는 **신규 프로젝트(Greenfield)**로, 고객용 웹 태블릿 UI, 관리자용 웹 관리 UI, Node.js Express 백엔드, SQLite 데이터베이스로 구성됩니다.

이 실행 계획은 요구사항, 사용자 스토리, 기술 스택을 기반으로 INCEPTION → CONSTRUCTION 두 단계를 거쳐 완성할 구조를 정의합니다.

---

## 상세 분석 요약

### 프로젝트 유형
- **분류**: Greenfield (신규 프로젝트)
- **기존 코드**: 없음
- **기존 아키텍처**: 없음
- **기존 팀**: 신규 개발팀

### 변환 범위 (N/A - Greenfield)
- 기존 시스템 마이그레이션 없음
- 아키텍처 변환 불필요

### 변화 영향 평가

| 영역 | 영향 | 설명 |
|------|------|------|
| **사용자 대면** | ✅ 높음 | 고객 UI, 관리자 UI 모두 신규 |
| **구조 변화** | ✅ 높음 | 전체 시스템 신규 구축 |
| **데이터 모델** | ✅ 높음 | Store, Table, Menu, Order, OrderHistory 등 신규 설계 |
| **API** | ✅ 높음 | REST + SSE 신규 설계 |
| **비기능 요구사항** | ✅ 높음 | Security, PBT, Resiliency 적용 필요 |

### 컴포넌트 구조 (계획)

```
테이블오더 서비스
├── Frontend (Next.js)
│   ├── 고객 UI (Customer Portal)
│   └── 관리자 UI (Admin Dashboard)
├── Backend (Node.js + Express)
│   ├── REST API
│   ├── SSE 실시간 업데이트
│   └── 비즈니스 로직
└── Database (SQLite)
    ├── Stores
    ├── Tables
    ├── Menus
    ├── Orders
    └── OrderHistory
```

### 위험 평가

| 항목 | 평가 | 근거 |
|------|------|------|
| **위험 수준** | **중간 (Medium)** | 다중 컴포넌트, 실시간 통신, 세션 관리 복잡 |
| **롤백 복잡도** | 낮음 | 신규 프로젝트라 롤백 불필요 (완전 재작성 가능) |
| **테스트 복잡도** | 중간 | 고객-관리자-백엔드 통합 테스트 필요 |
| **주요 리스크** | SSE 안정성 | 실시간 업데이트 지연/연결 끊김 처리 필수 |

---

## 워크플로우 시각화

```mermaid
flowchart TD
    Start(["테이블오더 서비스"])
    
    subgraph INCEPTION["🔵 INCEPTION PHASE"]
        WD["✅ Workspace Detection<br/>COMPLETED"]
        RA["✅ Requirements Analysis<br/>COMPLETED"]
        US["✅ User Stories<br/>COMPLETED"]
        WP["🔄 Workflow Planning<br/>IN PROGRESS"]
        AD["📝 Application Design<br/>EXECUTE"]
        UG["📝 Units Generation<br/>EXECUTE"]
    end
    
    subgraph CONSTRUCTION["🟢 CONSTRUCTION PHASE"]
        FD["📝 Functional Design<br/>EXECUTE (Per-Unit)"]
        NFRA["📝 NFR Requirements<br/>EXECUTE (Per-Unit)"]
        NFRD["📝 NFR Design<br/>EXECUTE (Per-Unit)"]
        CG["⚙️ Code Generation<br/>EXECUTE (Per-Unit)"]
        BT["✔️ Build and Test<br/>EXECUTE"]
    end
    
    subgraph OPERATIONS["🟡 OPERATIONS PHASE"]
        OPS["⏸️ Operations<br/>PLACEHOLDER"]
    end
    
    Start --> WD
    WD --> RA
    RA --> US
    US --> WP
    WP --> AD
    AD --> UG
    UG --> FD
    FD --> NFRA
    NFRA --> NFRD
    NFRD --> CG
    CG --> BT
    BT --> OPS
    OPS --> End(["완료"])
    
    style WD fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style RA fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style US fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style WP fill:#FFA726,stroke:#E65100,stroke-width:3px,color:#000
    style AD fill:#FFA726,stroke:#E65100,stroke-width:3px,stroke-dasharray:5 5,color:#000
    style UG fill:#FFA726,stroke:#E65100,stroke-width:3px,stroke-dasharray:5 5,color:#000
    style FD fill:#FFA726,stroke:#E65100,stroke-width:3px,stroke-dasharray:5 5,color:#000
    style NFRA fill:#FFA726,stroke:#E65100,stroke-width:3px,stroke-dasharray:5 5,color:#000
    style NFRD fill:#FFA726,stroke:#E65100,stroke-width:3px,stroke-dasharray:5 5,color:#000
    style CG fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style BT fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style OPS fill:#BDBDBD,stroke:#424242,stroke-width:2px,stroke-dasharray:5 5,color:#000
    style INCEPTION fill:#BBDEFB,stroke:#1565C0,stroke-width:3px,color:#000
    style CONSTRUCTION fill:#C8E6C9,stroke:#2E7D32,stroke-width:3px,color:#000
    style OPERATIONS fill:#FFF59D,stroke:#F57F17,stroke-width:3px,color:#000
    style Start fill:#CE93D8,stroke:#6A1B9A,stroke-width:3px,color:#000
    style End fill:#CE93D8,stroke:#6A1B9A,stroke-width:3px,color:#000
```

---

## 실행할 단계

### 🔵 INCEPTION PHASE

#### ✅ Workspace Detection (COMPLETED)
- **상태**: 완료
- **결과**: Greenfield 프로젝트 확인

#### ✅ Requirements Analysis (COMPLETED)
- **상태**: 완료
- **결과**: 기술 스택, 기능 범위, 확장 기능(Security/PBT/Resiliency) 확정

#### ✅ User Stories (COMPLETED)
- **상태**: 완료
- **결과**: 34개 사용자 스토리 (고객 16개, 관리자 20개, 기타 6개)

#### 🔄 Workflow Planning (IN PROGRESS)
- **상태**: 진행 중
- **목적**: 실행 계획 작성 및 단계 결정

#### 📝 Application Design (EXECUTE)
- **상태**: 실행 예정
- **근거**: 
  - ✅ 새로운 컴포넌트 필요 (Frontend, Backend, Database)
  - ✅ 아키텍처 설계 필요 (고객-관리자 UI 분리, SSE 기반 실시간 통신)
  - ✅ 서비스 계층 설계 필요 (API 엔드포인트, 비즈니스 로직 구조)
- **산출물**:
  - `aidlc-docs/inception/application-design/components.md` — 주요 컴포넌트 정의
  - `aidlc-docs/inception/application-design/component-methods.md` — 컴포넌트 메서드 및 책임
  - `aidlc-docs/inception/application-design/services.md` — 서비스 계층 설계

#### 📝 Units Generation (EXECUTE)
- **상태**: 실행 예정
- **근거**:
  - ✅ 여러 개 분리된 작업 단위 필요
  - ✅ 고객 UI ↔ 관리자 UI ↔ 백엔드 ↔ 데이터베이스 병렬 개발 가능
  - ✅ 각 단위별 서로 다른 기술(React/Next.js, Express, SQLite)
- **예상 단위 분해**:
  - **Unit 1**: Customer Frontend (Next.js 고객 UI)
  - **Unit 2**: Admin Frontend (Next.js 관리자 UI)
  - **Unit 3**: Backend Server (Express REST API + SSE)
  - **Unit 4**: Database & Data Models (SQLite)

---

### 🟢 CONSTRUCTION PHASE (Per-Unit Loop)

#### 📝 Functional Design (Per-Unit)
- **상태**: 실행 예정
- **근거**:
  - ✅ 각 단위마다 복잡한 비즈니스 로직 존재
  - ✅ 세션 라이프사이클, 주문 상태 관리, SSE 실시간 업데이트 설계 필요
- **산출물** (각 단위마다):
  - `aidlc-docs/construction/{unit-name}/functional-design/business-logic.md`
  - `aidlc-docs/construction/{unit-name}/functional-design/state-management.md`

#### 📝 NFR Requirements (Per-Unit)
- **상태**: 실행 예정
- **근거**:
  - ✅ Security 확장 기능 활성화 (bcrypt, JWT, HTTPS)
  - ✅ Performance 요구사항 (SSE 2초 이내, API < 500ms)
  - ✅ PBT 확장 기능 활성화 (가격 계산, 상태 전환 검증)
  - ✅ Resiliency 확장 기능 활성화 (연결 복구, 트랜잭션 원자성)
- **산출물** (각 단위마다):
  - `aidlc-docs/construction/{unit-name}/nfr-requirements/security.md`
  - `aidlc-docs/construction/{unit-name}/nfr-requirements/performance.md`
  - `aidlc-docs/construction/{unit-name}/nfr-requirements/testing.md`

#### 📝 NFR Design (Per-Unit)
- **상태**: 실행 예정
- **근거**: NFR Requirements 실행 시 NFR Design도 필요
- **산출물** (각 단위마다):
  - `aidlc-docs/construction/{unit-name}/nfr-design/security-patterns.md`
  - `aidlc-docs/construction/{unit-name}/nfr-design/error-handling.md`
  - `aidlc-docs/construction/{unit-name}/nfr-design/resilience-patterns.md`

#### ⏭️ Infrastructure Design (SKIP)
- **상태**: 스킵
- **근거**:
  - ❌ 초기 배포 환경 = 로컬 개발 (docker-compose 선택 가능, 필수 아님)
  - ❌ 클라우드 배포는 향후 확장
  - ❌ 현재 단계에서는 기본 구성만으로 충분
- **향후 재검토**: 클라우드 배포 필요 시 별도 실행

#### ⚙️ Code Generation (Per-Unit) - ALWAYS EXECUTE
- **상태**: 실행 예정 (필수)
- **근거**: 모든 프로젝트의 필수 단계
- **산출물** (각 단위마다):
  - 소스 코드 (TypeScript/JavaScript)
  - 유닛 테스트
  - 통합 테스트 (단위 간)

#### ✔️ Build and Test (ALWAYS EXECUTE)
- **상태**: 실행 예정 (필수)
- **근거**: 모든 코드의 컴파일, 테스트, 검증 필요
- **산출물**:
  - 빌드 지시사항
  - 유닛 테스트 실행 지시사항
  - 통합 테스트 실행 지시사항
  - 성능 테스트 지시사항

---

### 🟡 OPERATIONS PHASE
- **상태**: PLACEHOLDER
- **근거**: 향후 배포, 모니터링 확장 예정

---

## 단위별 작업 분해 (Units)

### Unit 1: Customer Frontend (고객 웹 UI)
- **기술**: Next.js (React 기반)
- **책임**:
  - 테이블 자동 로그인
  - 메뉴 조회 (카테고리별)
  - 장바구니 관리 (localStorage)
  - 주문 생성 및 확인
  - 주문 내역 조회 (SSE 실시간)
- **의존성**: Backend API, Database

### Unit 2: Admin Frontend (관리자 웹 UI)
- **기술**: Next.js (React 기반)
- **책임**:
  - 관리자 인증 (JWT)
  - 실시간 주문 모니터링 (SSE)
  - 주문 상태 관리
  - 테이블 관리
  - 메뉴 관리
- **의존성**: Backend API, Database

### Unit 3: Backend Server (서버)
- **기술**: Node.js + Express
- **책임**:
  - REST API 구현 (모든 CRUD)
  - SSE 실시간 스트림
  - 비즈니스 로직 처리
  - 세션 관리 (JWT)
  - 데이터 검증 및 보안
- **의존성**: Database

### Unit 4: Database & Models (데이터베이스)
- **기술**: SQLite
- **책임**:
  - 데이터 스키마 설계
  - 마이그레이션 스크립트
  - 시드 데이터 (초기 데이터)
- **의존성**: 없음

---

## 단위 간 통합 포인트

| 통합 포인트 | Unit 1 | Unit 2 | Unit 3 | Unit 4 |
|----------|--------|--------|--------|--------|
| **API 호출** | ✅ | ✅ | ✅ | ✅ |
| **SSE 구독** | ✅ | ✅ | ✅ | ✅ |
| **JWT 검증** | ✅ | ✅ | ✅ | ✅ |
| **데이터 저장** | ✅ | ✅ | ✅ | ✅ |
| **테이블 세션** | ✅ | ✅ | ✅ | ✅ |

---

## 병렬 개발 가능 단위

✅ **병렬 개발 가능**:
- Unit 1 (고객 UI) ↔ Unit 2 (관리자 UI) — 독립적
- Unit 3 (백엔드) — Unit 1/2와 병렬 (Mock API로 개발 가능)

⚠️ **순차 의존**:
- Unit 4 (데이터베이스) — 먼저 설계 후 Unit 3에서 사용

**권장 순서**:
1. Unit 4 (데이터베이스) — 핵심 데이터 모델 정의
2. Unit 3 (백엔드) — API 설계 및 구현
3. Unit 1 & Unit 2 (병렬) — 고객/관리자 UI 개발

---

## 예상 타임라인

| 단계 | 단위 | 예상 시간 | 총 시간 |
|------|------|---------|--------|
| **INCEPTION** | 모두 | 2-3일 | 2-3일 |
| **CONSTRUCTION** | Unit 4 | 2-3일 | 6-10일 |
| | Unit 3 | 4-5일 | |
| | Unit 1 & 2 | 4-6일 | |
| **Build & Test** | 모두 | 2-3일 | |
| **합계** | | | 10-15일 |

---

## 성공 기준

### 기능적 완성도
- ✅ 고객이 테이블 설정 → 주문 생성 → 조회까지 전체 플로우 완성
- ✅ 관리자가 로그인 → 모니터링 → 주문/테이블/메뉴 관리까지 완성
- ✅ 실시간 업데이트 (SSE) 정상 작동 (2초 이내)

### 품질 기준
- ✅ 모든 P0 우선순위 스토리 구현
- ✅ Security 확장: bcrypt, JWT 적용
- ✅ PBT 확장: 가격/상태 전환 검증 적용
- ✅ Resiliency 확장: 재연결, 트랜잭션 원자성 적용
- ✅ 자동화 테스트 커버리지 > 80%

### 배포 준비도
- ✅ 로컬 개발 환경 완성
- ✅ Docker 환경 구성 (선택)
- ✅ 모든 데이터 마이그레이션 테스트 완료

---

## 주요 리스크 및 대응

| 리스크 | 영향 | 대응 방안 |
|--------|------|---------|
| **SSE 연결 불안정** | 고 | 지수 백오프 재연결 로직 구현 |
| **세션 관리 복잡성** | 중 | 명확한 세션 라이프사이클 설계 (Functional Design에서) |
| **실시간 데이터 동기화** | 중 | 트랜잭션 기반 처리 + 테스트 (NFR Design에서) |
| **다중 사용자 동시 접근** | 중 | 데이터베이스 락 + PBT 검증 |

---

## 검토 및 승인

이 실행 계획은 다음을 기반으로 작성되었습니다:
- ✅ Workspace Detection 결과
- ✅ Requirements Analysis (기술 스택, 기능 범위)
- ✅ User Stories (34개, 우선순위 정의)
- ✅ 확장 기능 적용 상태 (Security, PBT, Resiliency 모두 활성)

**다음 단계**: Application Design → Units Generation → CONSTRUCTION PHASE

