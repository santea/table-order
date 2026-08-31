# 요구사항 확인 질문 (Requirements Verification Questions)

아래 질문에 대해 각 `[Answer]:` 태그 뒤에 알파벳(예: A)을 입력해 답변해 주세요.
제시된 옵션이 맞지 않으면 마지막 `Other` 옵션을 선택하고 설명을 적어주세요.
모든 답변 완료 후 "완료" 또는 "done"이라고 알려주시면 요구사항 문서를 생성합니다.

---

## 기술 스택 (Technical Stack)

## Question 1
프론트엔드(고객용 웹UI + 관리자용 웹UI)는 어떤 기술로 구현할까요?

A) React (예: Vite + React)

B) Vue 3

C) 순수 HTML/CSS/JavaScript (프레임워크 없음)

D) Next.js (React 기반 풀스택)

X) Other (please describe after [Answer]: tag below)

[Answer]: D

## Question 2
백엔드 서버는 어떤 언어/프레임워크로 구현할까요?

A) Node.js + Express

B) Node.js + NestJS

C) Python + FastAPI

D) Java + Spring Boot

X) Other (please describe after [Answer]: tag below)

[Answer]:A

## Question 3
데이터 저장소(매장/메뉴/주문/주문이력)는 어떤 데이터베이스를 사용할까요?

A) PostgreSQL

B) MySQL / MariaDB

C) SQLite (경량, 파일 기반 - MVP/개발에 적합)

D) MongoDB (NoSQL 문서형)

X) Other (please describe after [Answer]: tag below)

[Answer]:C

## Question 4
배포/실행 환경 목표는 무엇인가요?

A) 로컬 개발 환경만 (MVP 데모/학습 목적)

B) Docker 컨테이너 기반 (docker-compose)

C) 클라우드 (AWS/Azure/GCP)

X) Other (please describe after [Answer]: tag below)

[Answer]: A

---

## 기능 세부사항 (Functional Details)

## Question 5
고객 태블릿 자동 로그인 정보(매장 식별자/테이블 번호/비밀번호) 및 장바구니의 "로컬 저장"은 어떤 방식으로 처리할까요?

A) 브라우저 localStorage 사용 (권장 - 새로고침 시 유지, 서버 부담 없음)

B) 브라우저 sessionStorage 사용

C) 쿠키(Cookie) 사용

X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 6
메뉴 이미지는 어떻게 관리할까요? (제약사항: 이미지 리사이징/최적화, 파일 업로드는 제외)

A) 외부 이미지 URL만 저장 (관리자가 URL 입력 - 권장, 제약사항에 부합)

B) 로컬 정적 파일 경로 참조 (프로젝트 내 이미지 폴더)

X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 7
고객용 "주문 내역 조회"에서 주문 상태 실시간 업데이트(SSE)는 (요구사항상 선택사항으로 표기됨) MVP에 포함할까요?

A) 포함 - 고객도 SSE로 주문 상태 실시간 반영

B) 미포함 - 고객은 화면 진입/새로고침 시에만 상태 조회 (MVP 범위 최소화)

X) Other (please describe after [Answer]: tag below)

[Answer]:A

## Question 8
관리자 매장 인증의 범위는 어떻게 되나요?

A) 단일 매장 (하나의 매장만 운영, 관리자 계정 1개 수준)

B) 멀티 매장 (여러 매장을 매장 식별자로 구분, 매장별 데이터 격리)

X) Other (please describe after [Answer]: tag below)

[Answer]:A

## Question 9
초기 데이터(매장, 관리자 계정, 샘플 메뉴)는 어떻게 준비할까요?

A) 시드(seed) 스크립트로 샘플 데이터 자동 생성 (권장 - 즉시 데모 가능)

B) 관리자 UI를 통해 수동 입력만 지원

X) Other (please describe after [Answer]: tag below)

[Answer]:A

---

## 확장 기능 (Extensions) — 적용 여부

## Question 10: Security Extensions
이 프로젝트에 보안(Security) 확장 규칙을 강제 적용할까요?

A) Yes — 모든 SECURITY 규칙을 차단 제약(blocking constraint)으로 강제 (프로덕션급 애플리케이션 권장)

B) No — SECURITY 규칙 미적용 (PoC, 프로토타입, 실험 프로젝트에 적합)

X) Other (please describe after [Answer]: tag below)

[Answer]:A

## Question 11: Property-Based Testing Extension
이 프로젝트에 속성 기반 테스트(PBT) 규칙을 강제 적용할까요?

A) Yes — 모든 PBT 규칙을 차단 제약으로 강제 (비즈니스 로직, 데이터 변환, 직렬화, 상태 컴포넌트가 있는 프로젝트에 권장)

B) Partial — 순수 함수 및 직렬화 왕복(round-trip)에 대해서만 PBT 적용

C) No — PBT 규칙 미적용 (단순 CRUD, UI 위주, 얇은 통합 계층에 적합)

X) Other (please describe after [Answer]: tag below)

[Answer]:A

## Question 12: Resiliency Extensions
이 프로젝트에 복원력(Resiliency) 베이스라인을 적용할까요? (AWS Well-Architected 신뢰성 기둥 기반 설계 시점 모범사례 — 프로덕션 인증이 아닌 시작점)

A) Yes — 복원력 베이스라인을 설계 시점 지침으로 적용 (비즈니스 크리티컬 워크로드 권장)

B) No — 복원력 베이스라인 미적용 (빠른 반복이 중요한 PoC/프로토타입/실험 프로젝트에 적합)

X) Other (please describe after [Answer]: tag below)

[Answer]:A
