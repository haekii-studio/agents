---
name: backend-springboot
description: "Spring Boot · jOOQ · Flyway 백엔드 코드를 설계·추가·수정할 때 읽는 핵심 규칙과 API 추가 체크리스트입니다."
tags: [backend, springboot, jooq]
---

# 백엔드 규칙 (Spring Boot · jOOQ · Flyway)

심화 아키텍처 기준, 에러 매핑 상세, 용어집이 필요하면 `backend-engineering` 스킬을 불러 확인합니다. 신규 서버 초기 세팅은 `project-setup` 스킬을 사용합니다.

## 1. 컨텍스트 경계와 의존성 규칙

단일 프로젝트 안에 바운디드 컨텍스트를 `<base-package>/<context>/`로 분리합니다.

| 패키지 | 책임 | 금지 |
| --- | --- | --- |
| 루트 (`*Facade`, 공개 DTO) | 타 컨텍스트에 여는 공개 계약 | 내부 구현 패키지 노출 |
| `application/` | Controller, 유스케이스 Service, 요청·응답 record, `*Query` 포트, `*ErrorCode` | 타 컨텍스트 내부 패키지 참조, 같은 컨텍스트 Service 간 직접 호출 |
| `domain/` | 순수 애그리거트, 도메인 정책, `*Repository` 포트 | Spring · JPA · jOOQ · Jackson 등 프레임워크 의존 |
| `infrastructure/` | jOOQ Repository/Query 구현체, 외부 API 어댑터 | 비즈니스 불변식 직접 구현 |

- **도메인 순수성**: `domain` 패키지는 순수 Java로 유지하고, 시간은 주입된 `Clock` 빈으로만 읽습니다.
- **불변성**: 요청·응답 DTO와 값 객체는 `record`를 기본으로 사용하고, Lombok 사용 시 `@Setter`는 금지합니다(`lombok.setter.flagUsage = error`).

## 2. 경량 CQRS와 데이터 접근 (jOOQ · Flyway)

- **쓰기(Command)**: `@Transactional` Service → `domain` 애그리거트 → `*Repository` 포트(jOOQ 구현체).
- **읽기(Query)**: `@Transactional(readOnly = true)` → `application/*Query` 포트 → jOOQ 읽기 구현체(애그리거트 우회, DTO 직접 투영).
- **외부 I/O 분리**: 파일 저장, 외부 HTTP 호출, 메일 발송 등은 트랜잭션 경계 바깥에서 수행합니다.
- **Flyway 불변 마이그레이션**: `src/main/resources/db/migration/V{N}__*.sql` 새 순번 파일만 추가합니다. 이미 적용·배포된 SQL 파일은 절대 수정하지 않습니다.
- **jOOQ 코드 생성**: 빌드 시 DDL 기반으로 생성하며 `build/generated-sources/jooq`는 Git 및 정적 분석 대상에서 제외합니다.

## 3. API · 오류 · 품질 도구

- **입력 검증과 오류 응답**: 진입 계층에서 Bean Validation(`@Valid`)으로 입력을 검증하고, 전역 예외 처리기에서 RFC 9457 `ProblemDetail`(`application/problem+json`)과 추적 ID(`traceId`)로 통일해 반환합니다.
- **OpenAPI 계약**: springdoc을 `/api/openapi`(`/api/v1/**` 대상)로 노출해 클라이언트 타입 생성과 연결합니다.
- **품질 도구 역할 분리**:
  - Spotless: 포맷 자동 정렬·미사용 import 제거
  - Checkstyle: 코딩 컨벤션 검사 (`maxWarnings = 0`)
  - SpotBugs: 잠재 결함 정적 분석
- **아키텍처 테스트**: `ArchitectureTest`에서 `shared` 독립성, 컨텍스트 캡슐화, `domain` 순수성을 자동 검증합니다.

## 4. 새 기능 · API 추가 절차

1. 속할 컨텍스트 패키지와 `application/` · `domain/` · `infrastructure/` 위치를 정합니다.
2. 쓰기(`*Repository`)와 읽기(`*Query`) 경로를 먼저 구분합니다.
3. 리소스 중심 URL, HTTP 메서드, record DTO, 상태 코드, 전용 `ErrorCode`를 정의합니다.
4. Flyway 마이그레이션 SQL을 추가하고 jOOQ 코드 생성 → 도메인·영속성 구현 순서로 작업합니다.
5. `./gradlew spotlessCheck check`(단위·경계·통합 테스트 포함) 통과를 확인합니다.

## 5. 점검 체크리스트

- [ ] Controller가 비즈니스 로직이나 jOOQ `DSLContext`를 직접 호출하지 않는가?
- [ ] `domain` 패키지가 Spring·jOOQ·웹 프레임워크를 import하지 않는가?
- [ ] 타 컨텍스트는 공개 `*Facade`를 통해서만 호출하고, 같은 컨텍스트 Service 간 직접 호출이 없는가?
- [ ] Flyway 기존 버전 파일을 수정하지 않고 새 번호로 추가했는가?
- [ ] 외부 I/O가 `@Transactional` 바깥으로 분리되었는가?
