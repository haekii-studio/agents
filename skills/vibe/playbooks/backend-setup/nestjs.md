---
title: 프로젝트 구성 (NestJS · Fastify · Drizzle)
summary: Node.js 24 · NestJS 12 · Fastify 5 · Drizzle ORM · PostgreSQL 17 · Vitest 5까지 빈 서버가 바로 빌드·테스트되도록 세팅하는 절차입니다.
---

라이브러리 목록은 [표준 라이브러리](../../../backend-engineering/references/standard-libraries/nestjs.md), 디렉토리 배치는 [디렉토리·패키지 구조](../../../backend-engineering/references/directory-structure/nestjs.md), API·에러·데이터 접근·코드 스타일 규칙은 각 `nestjs.md` 레퍼런스를 따릅니다.

## 1. 프로젝트 초기화와 의존성 설치

`server/` 폴더를 독립 `pnpm` 프로젝트로 초기화하고 NestJS 12 + Fastify 5 + Drizzle + Zod + Vitest 의존성을 설치합니다.

```bash
mkdir -p server && cd server
pnpm init
pnpm add @nestjs/common @nestjs/core @nestjs/platform-fastify @nestjs/swagger fastify @fastify/cookie @fastify/static reflect-metadata rxjs drizzle-orm pg zod dotenv
pnpm add -D typescript tsx @types/node @types/pg drizzle-kit vitest @nestjs/testing eslint @eslint/js typescript-eslint prettier
```

- `package.json`에 `"engines": { "node": ">=24.0.0" }`을 명시합니다.
- `tsconfig.json`과 `tsconfig.build.json`을 분리해 `strict: true`, `noUncheckedIndexedAccess: true`, `emitDecoratorMetadata: true`, `experimentalDecorators: true`를 켭니다.

## 2. 초기 마이그레이션과 Drizzle 스키마 연결

1. `drizzle/0001_initial.sql`에 초기 DDL(확장·테이블·인덱스)을 작성합니다.
2. `src/shared/persistence/schema.ts`에 대응하는 Drizzle `pgTable` 스키마를 정의합니다.
3. `src/shared/persistence/migrate.ts`에 체크섬 기반 버전 관리 SQL 마이그레이션 실행기를 두고 `pnpm migrate` 스크립트로 연결합니다.
4. `src/shared/persistence/tx-manager.ts`에 `AsyncLocalStorage` 기반 `inWriteTx` / `inReadTx` 트랜잭션 매니저를 구성합니다.

## 3. Fastify 5 진입점 · 추적 ID · RFC 9457 예외 필터

1. `src/shared/web/trace-id.context.ts`: Fastify `onRequest` 훅에서 `traceId`를 `AsyncLocalStorage`와 `X-Trace-Id` 헤더에 기록합니다.
2. `src/shared/web/problem-details.filter.ts`: `BusinessException`, `DomainRuleViolation`, `ZodError`, `HttpException`을 RFC 9457(`application/problem+json`)로 통일합니다.
3. `src/shared/web/health.controller.ts`: `GET /api/v1/health` → `{"status": "UP"}`.
4. `src/main.ts`: `FastifyAdapter`, `@fastify/cookie`, CORS, `ProblemDetailsExceptionFilter`, `SwaggerModule`(`/api/v1/openapi.json`)을 연결합니다.
   - 주의: `fastify.setNotFoundHandler(...)`를 직접 호출하지 않습니다(NestJS 12 `RoutesResolver`와 충돌).

## 4. 첫 바운디드 컨텍스트와 경계 테스트 작성

1. `src/modules/<context>/` 아래 `index.ts`, `<context>.facade.ts`, `<context>.module.ts`, `application/`, `domain/`, `infrastructure/`를 생성합니다.
2. 모든 생성자 주입 파라미터에 `@Inject(TokenOrClass)`를 명시해 `tsx`·`vitest`·`tsc` 간 DI 일관성을 확보합니다.
3. `test/architecture-boundary.spec.ts`를 추가해 `domain/` 순수성, `shared/` 독립성, 타 컨텍스트 내부 경로 참조 금지를 자동 검증합니다.
4. `app.inject()`(Fastify 내장 테스트)로 포트 바인딩 없이 헬스체크·예외 응답·인증 흐름을 검증합니다.

## 5. 품질 스크립트와 동작 확인

`package.json`에 통합 검증 스크립트를 등록합니다.

```json
{
  "scripts": {
    "dev": "tsx watch src/main.ts",
    "build": "tsc -p tsconfig.build.json",
    "migrate": "tsx src/shared/persistence/migrate.ts",
    "openapi:export": "tsx src/scripts/export-openapi.ts",
    "typecheck": "tsc --noEmit",
    "lint": "eslint \"src/**/*.ts\" \"test/**/*.ts\"",
    "test": "vitest run",
    "check": "pnpm typecheck && pnpm lint && pnpm test && pnpm build"
  }
}
```

```bash
pnpm check
pnpm migrate
pnpm dev
```

서버 기동 후 아래 두 엔드포인트 응답을 확인합니다.

- `GET http://127.0.0.1:3000/api/v1/health` → `{"status":"UP"}` + `X-Trace-Id` 헤더
- `GET http://127.0.0.1:3000/api/v1/openapi.json` → OpenAPI JSON 명세
