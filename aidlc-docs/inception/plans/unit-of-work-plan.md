# Unit of Work Plan

## 개요

테이블오더 서비스를 4개의 작업 단위로 분해합니다. Workflow Planning에서 이미 단위가 식별되었으므로, 이 계획은 각 단위를 세부 정의하고 스토리를 매핑합니다.

---

## 예정된 4개 단위

1. **Unit 1**: Customer Frontend (고객 웹 UI - Next.js)
2. **Unit 2**: Admin Frontend (관리자 웹 UI - Next.js)
3. **Unit 3**: Backend Server (Express API + SSE)
4. **Unit 4**: Database & Models (SQLite 스키마)

---

## 단위 분해 확인 질문

### Question 1: 개발 순서
4개 단위의 개발 순서는?

A) 순차: Unit 4 → Unit 3 → Unit 1&2 (병렬)

B) 병렬: 모든 단위 동시 개발 (Mock API 사용)

C) 역순: Unit 1&2 → Unit 3 → Unit 4

[Answer]: A

### Question 2: 단위 간 통신
Unit 1&2 (UI)와 Unit 3 (Backend) 간 통신은?

A) Mock API로 개발 중 독립 진행, 나중에 통합

B) 처음부터 실제 API 호출 (순차 개발 필수)

[Answer]: A

### Question 3: 공유 코드
Unit 1&2 간 공유 코드 (UI 컴포넌트, 유틸리티)는?

A) 완전 독립 (코드 중복 감수)

B) 공유 라이브러리 (yarn workspaces)

[Answer]: A

### Question 4: 단위별 저장소
각 단위를 별도 Git 저장소로?

A) 모노레포 (한 저장소에 모든 단위)

B) 멀티 레포 (각 단위별 저장소)

[Answer]: A

### Question 5: 스토리 분배
34개 스토리를 4개 단위에 어떻게 분배?

A) 다음과 같이 분배
   - Unit 1: US-C-001~016 (고객 스토리 16개)
   - Unit 2: US-A-001~020 (관리자 스토리 20개)
   - Unit 3: 모든 백엔드 로직 + Security/PBT/Resiliency 스토리
   - Unit 4: 데이터 스키마 + 시드

B) 다른 분배 방식이 있으면 설명

[Answer]: A

---

## PART 2: Unit 생성 체크리스트

다음 질문들에 모두 답변한 후, 아래 단계를 실행합니다:

- [ ] Step 1: 단위별 책임 및 경계 정의 (unit-of-work.md)
- [ ] Step 2: 단위 간 의존성 및 통합 포인트 정의 (unit-of-work-dependency.md)
- [ ] Step 3: 34개 스토리를 4개 단위에 매핑 (unit-of-work-story-map.md)
- [ ] Step 4: 코드 조직 전략 (디렉토리 구조) 문서화
- [ ] Step 5: 사용자 승인 대기

---

## 다음 단계

1. **모든 질문에 [Answer]: A 태그로 답변 입력**
2. **"완료" 또는 "단위 생성 준비 완료"라고 알려주기**
3. **4개 Unit 아티팩트 생성**
4. **CONSTRUCTION Phase로 진행**
