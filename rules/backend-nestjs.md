---
name: backend-nestjs
description: "NestJS · Fastify · Drizzle · PostgreSQL 백엔드 코드를 설계·추가·수정할 때 읽는 핵심 규칙과 API 추가 체크리스트입니다."
tags: [backend, nestjs, drizzle]
---

# 백엔드 규칙 (NestJS · Fastify · Drizzle)

심화 아키텍처 기준, 에러 매핑 상세, 용어집이 필요하면 `backend-engineering` 스킬을 불러 확인합니다. 신규 서버 초기 세팅은 `project-setup` 스킬을 사용합니다.

## 1. 컨텍스트 경계와 의존성 규칙

모듈러 모놀리스 바운디드 컨텍스트를 `src/modules/<context>/`에 둡니다.

| 경로 | 책임 | 금지 |
| --- | --- | --- |
| 루트 (`index.ts`, `*.facade.ts`, `*.module.ts`) | 타 컨텍스트에 여는 공개 계약(`*Facade`, DTO, SPI) | 내부 구현 노출 |
| `application/` | Controller, 트랜잭션 Service, `*.requests.ts`, `*.views.ts`, `*Query` 포트, `*ErrorCode` | 타 컨텍스트 내부 경로 참조, 같은 컨텍스트 Service 간 직접 호출 |
| `domain/` | 순수 애그리거트, 도메인 정책, `*Repository` 포트 | NestJS · Fastify · Drizzle · `pg` import, `new Date()`/`Date.now()` 직접 호출 |
| `infrastructure/` | `drizzle-*.repository.ts`, `drizzle-*.query.ts`, 외부 HTTP/Git 어댑터 | 비즈니스 불변식 직접 구현 |

- **다중 애그리거트/피처 분리**: `domain/` 애그리거트가 2개 이상이면 `domain/<aggregate>/`, `application/` Controller/Service 쌍이 2개 이상이면 `application/<feature>/`로 나눕니다.
- **명시적 `@Inject(...)`**: `tsx`·`vitest`는 `emitDecoratorMetadata`를 생략할 수 있으므로 생성자 주입 토큰·클래스마다 `@Inject(TokenOrClass)`를 명시합니다.
- **1파일 1클래스**: 클래스 파일은 역할별로 분리하고, 클래스 전용 상수·헬퍼는 `static` / `private static`으로 응집합니다.

## 2. DTO · 도메인 모델 · 경량 CQRS

- **선언적 DTO (`*.requests.ts` / `*.views.ts`)**: Controller·Service 안에 인라인 `z.object(...)`를 쓰지 않고 별도 요청 DTO 파일에 모아 입력 검증과 OpenAPI 명세를 함께 등록합니다.
- **제어된 가변 도메인 모델**: 도메인 파일명에 `.entity.ts`·`.vo.ts`·`.dto.ts` 접미사를 쓰지 않습니다. `readonly` 필드와 `static create()`(불변식 검증)·`static reconstitute()`(복원)를 두고 상태 변경은 의도 메서드로만 수행합니다.
- **경량 CQRS**:
  - 쓰기(Command): `TxManager.inWriteTx` + `domain/*Repository`
  - 읽기(Query): `TxManager.inReadTx` + `application/*Query` (애그리거트 우회)
  - `inReadTx` 안에서 `inWriteTx` 중첩 호출은 즉시 차단합니다.
- **외부 I/O 분리**: 파일 저장, 외부 HTTP 요청, Git 작업, LLM 호출은 반드시 트랜잭션 바깥에서 수행합니다.
- **시간 주입**: 도메인·서비스는 주입된 `Clock` 포트만 사용합니다.

## 3. Fastify · 오류 · 마이그레이션

- **오류 응답**: 모든 예외는 RFC 9457(`application/problem+json`) 형식으로 통일하고 `X-Trace-Id`(`AsyncLocalStorage`)를 포함합니다.
- **불변 SQL 마이그레이션**: `drizzle/NNNN_*.sql` 번호순 파일만 추가합니다. 이미 적용·배포된 SQL 파일은 수정하지 않습니다.
- **시크릿 차단**: 외부 입력·지식·카탈로그 본문 저장 시 실물 시크릿 패턴을 검사해 차단합니다.
- **Fastify 주의**: `fastify.setNotFoundHandler(...)`를 직접 덮어쓰지 않습니다(NestJS `RoutesResolver`와 충돌).
- **주석 원칙**: 코드 직역이 아니라 **왜 이렇게 작성했는지(Why)**만 적습니다. `domain/`·`application/`은 업무 언어로, `infrastructure/`·`shared/`는 기술 언어로 씁니다.

## 4. 새 기능 · API 추가 절차

1. 속할 컨텍스트와 `application/` · `domain/` · `infrastructure/` 파일 위치를 정합니다.
2. 요청이 쓰기(`*Repository`)인지 읽기(`*Query`)인지 분리합니다.
3. 리소스 중심 URL, HTTP 메서드, 요청·응답 DTO, 상태 코드, 전용 에러 코드를 먼저 고정합니다.
4. 마이그레이션이 필요하면 새 순번 SQL을 추가한 뒤 도메인 모델과 영속성 구현을 작성합니다.
5. `typecheck` · `lint` · `test`(아키텍처 경계 AST 테스트 포함) · `build`를 실행해 통과를 확인합니다.

## 5. 점검 체크리스트

- [ ] Controller가 비즈니스 로직이나 Repository 직접 호출을 담고 있지 않은가?
- [ ] `domain/`이 웹·DB·DI 프레임워크와 `Date.now()`에 의존하지 않는가?
- [ ] 같은 컨텍스트의 Service끼리 직접 호출하거나 타 컨텍스트 내부를 import하지 않는가?
- [ ] 외부 I/O가 `inWriteTx`/`inReadTx` 바깥에 배치되었는가?
- [ ] 파일·이미지 첨부 파이프라인이 필요하면 `media-pipeline` 스킬을 확인했는가?
