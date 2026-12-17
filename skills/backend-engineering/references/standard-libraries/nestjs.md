---
title: 표준 라이브러리 (NestJS)
summary: 표준 지정 영역에 대응하는 Node.js 24 · NestJS 12 · Fastify 5 · Drizzle 채택 도구 목록입니다.
---

## 런타임과 빌드

| 영역 | 채택 도구 | 비고 |
| --- | --- | --- |
| 런타임 · 패키지 | Node.js 24 LTS · pnpm · TypeScript (`strict`) | `engines.node >= 24.0.0`, `server/` 내부 락파일 고립 |
| 프레임워크 | NestJS 12 (`@nestjs/core`, `@nestjs/common`) | 모듈러 모놀리스 DI · 바운디드 컨텍스트 경계 |
| HTTP 어댑터 | Fastify 5 (`@nestjs/platform-fastify`, `fastify`) | 높은 처리량, `app.inject()` 고속 통합 테스트 |
| 개발 실행 | `tsx` (`tsx watch src/main.ts`) | 빠른 TS 실행 (명시적 `@Inject(...)` 규칙 병행) |

## 애플리케이션 라이브러리

| 영역 | 채택 라이브러리 | 역할 |
| --- | --- | --- |
| 쿠키 · 정적 서빙 | `@fastify/cookie`, `@fastify/static` | HttpOnly 세션 쿠키, 단일 컨테이너 정적 SPA 서빙 |
| 입력 검증 · 환경변수 | `zod` (v4+) | 요청 DTO 검증·정규화, 환경변수 스키마 검증 |
| 데이터 접근 | `drizzle-orm`, `pg` | SQL 중심 타입 안전 쿼리 빌더 + PostgreSQL 드라이버 |
| 스키마 마이그레이션 | `drizzle-kit` + 버전 관리 SQL 마이그레이션 | 자동 DDL 금지, 체크섬 기반 SQL 실행 |
| API 명세 | `@nestjs/swagger` (v12+) | OpenAPI JSON 생성 (`/api/v1/openapi.json`) |
| MCP 게이트웨이 *(선택)* | `@modelcontextprotocol/sdk` | Streamable HTTP `/mcp` 어댑터 (`reply.hijack()` 연동) |
| AI 런타임 *(선택)* | Vercel AI SDK (`ai`, `@ai-sdk/mcp`) | `infrastructure/` 포트 구현체로 격리 |

- TypeORM처럼 도메인 엔티티에 `@Entity()` 데코레이터를 강제하는 Active Record/데코레이터 ORM은 쓰지 않습니다. 데이터 접근은 Drizzle ORM으로 일원화합니다.
- `@nestjs/platform-fastify`의 peerDependencies에 맞춰 `@fastify/static` 메이저 버전을 정렬합니다.

## 코드 품질과 테스트

| 영역 | 채택 도구 | 역할 |
| --- | --- | --- |
| 포맷 | Prettier | 코드 서식 통일 |
| 정적 린트 | ESLint 10 (`@eslint/js`, `typescript-eslint`) | 미사용 변수·결함 패턴 검사 (`maxWarnings = 0`) |
| 타입 검사 | `tsc --noEmit` (`strict`, `noUncheckedIndexedAccess`) | 컴파일 단계 타입 안전 검증 |
| 단위 · 통합 테스트 | Vitest 5 (`vitest`), `@nestjs/testing`, `app.inject()` | 도메인·경계 테스트 및 포트 바인딩 없는 Fastify HTTP 통합 테스트 |
