---
title: 디렉토리·패키지 구조 (NestJS)
summary: 공통 구조 기준을 Node.js 24 · NestJS 12(Fastify 5) · Drizzle 프로젝트에 적용한 디렉토리와 모듈 경계 배치입니다.
---

## 프로젝트 최상위 디렉토리

```tree
server/
  drizzle/                  # 버전 관리 SQL 마이그레이션 (0001_initial.sql 등)
  src/
    main.ts                 # NestFastifyApplication 부트스트랩 · Swagger · 전역 필터
    app.module.ts           # 루트 NestJS 모듈
    shared/                 # 업무 지식이 없는 순수 기술 기반
      config/               # Zod 환경변수 로더
      domain/               # Clock 포트, EntityData<T>, DomainRuleViolation, 공용 순수 정책
      error/                # ErrorCode, BusinessException, ProblemDetails
      persistence/          # Drizzle 스키마, TxManager, 커서 페이징, PG 예외 변환, migrate.ts
      web/                  # TraceId 훅, Zod OpenAPI 파이프/데코레이터, ProblemDetailsExceptionFilter, HealthController
    modules/
      <context>/            # 독립된 바운디드 컨텍스트 (예: identity, ontology, catalog)
        index.ts            # 타 컨텍스트가 import할 수 있는 유일한 공개 계약 진입점
        <context>.facade.ts # *Facade 인터페이스 · DI 토큰(Symbol) · 공개 DTO · 확장 SPI
        <context>.module.ts # @Module({ exports: [*Facade 토큰, 확장 SPI] })
        application/        # Controller · Service · *.requests.ts · *.views.ts · *Query 포트 · *ErrorCode · Facade 구현체
        domain/             # 순수 애그리거트 · 도메인 정책 · *Repository 포트
        infrastructure/     # Drizzle*Repository · Drizzle*Query · 외부 어댑터
  test/
    architecture-boundary.spec.ts
  drizzle.config.ts
  eslint.config.mjs
  package.json
  tsconfig.json
  tsconfig.build.json
  vitest.config.ts
```

- `modules/<context>/index.ts`에는 외부에 공개할 계약(`*Facade` 토큰·타입, 공개 DTO, 확장 SPI, `<Context>Module`)만 명시적 named export로 선언하고 `export *`를 쓰지 않습니다.
- `drizzle/` 마이그레이션 파일은 버전 관리 대상이며, 이미 배포된 SQL 파일은 수정하지 않습니다.

## 컨텍스트 내부 폴더 분리 기준

애그리거트나 기능이 커질 때는 같은 계층에 파일을 평탄하게 쌓지 않고 하위 폴더로 분리합니다.

- **`domain/` 애그리거트 분리**: 컨텍스트에 애그리거트가 **2개 이상**이면 `domain/<aggregate>/` 하위 폴더로 나눕니다. 각 폴더에 도메인 모델(`<aggregate>.ts`), 전용 리포지토리 포트(`<aggregate>.repository.ts`), 해당 애그리거트 정책을 함께 둡니다. 애그리거트가 1개뿐이면 `domain/` 직하를 유지합니다.
- **`application/` 기능 분리**: 컨텍스트에 Controller/Service 쌍이 **2개 이상**이면 `application/<feature>/` 하위 폴더로 나누어 `<feature>.controller.ts`, `<feature>.service.ts`, `<feature>.requests.ts`를 함께 둡니다. 컨텍스트 공용 요소(`<context>.error-code.ts`, `<context>.query.ts`, `<context>.views.ts`, `<context>.facade.impl.ts`, 공용 Guard)만 `application/` 루트에 남깁니다.
- **`infrastructure/` 리포지토리 분리**: 애그리거트당 `drizzle-<aggregate>.repository.ts` 1파일로 분리해 한 파일에 여러 리포지토리를 몰아넣지 않습니다.

```tree
modules/identity/
  index.ts
  identity.facade.ts
  identity.module.ts
  application/
    identity.error-code.ts
    identity.query.ts
    identity.views.ts
    identity.facade.impl.ts
    session.guard.ts
    auth/
      auth.controller.ts
      auth.service.ts
      auth.requests.ts
    token/
      pat.controller.ts
      pat.service.ts
      pat.requests.ts
    project/
      project.controller.ts
      project.service.ts
      project.requests.ts
  domain/
    password-hasher.ts
    user/
      user.ts
      user.repository.ts
    token/
      personal-access-token.ts
      pat.repository.ts
    project/
      project.ts
      project.repository.ts
  infrastructure/
    drizzle-user.repository.ts
    drizzle-pat.repository.ts
    drizzle-project.repository.ts
    drizzle-identity.query.ts
    scrypt-password-hasher.ts
    bootstrap-owner.runner.ts
```

## 경계 검사 (`architecture-boundary.spec.ts`)

의존성 경계와 구조 규칙은 Vitest 단위 테스트(`test/architecture-boundary.spec.ts`)에서 `src/**/*.ts`를 정적 스캔해 강제합니다.

| 검사 항목 | NestJS 기준 차단 대상 |
| --- | --- |
| `shared` 독립성 | `shared/`에서 `modules/**` 참조 |
| 컨텍스트 캡슐화 | 다른 컨텍스트의 `application/`, `domain/`, `infrastructure/` 내부 파일 직접 참조 (`modules/<other>` 루트만 허용) |
| `domain` 순수성 | `../application/`, `../infrastructure/`, `@nestjs/*`, `drizzle-orm`, `fastify`, `@fastify/*`, `pg` |
| 비순환 방향 | 하위 컨텍스트에서 상위 컨텍스트로의 역참조 (확장 필요 시 상위 컨텍스트가 루트에 SPI 레지스트리를 공개하고 하위 컨텍스트가 등록) |
| 도메인 파일명 규칙 | `modules/*/domain/` 내 `.entity.ts` · `.vo.ts` · `.dto.ts` 기술 접미사 |
| DTO 분리 규칙 | `*.controller.ts` · `*.service.ts` 내부의 인라인 `z.object(` 선언 |
| Service 독립성 | 같은 컨텍스트 내 `*.service.ts` 간 직접 import |
| 클래스 파일 규율 | `modules/` 클래스 파일(`*.requests.ts` 제외)의 다중 클래스, 바깥 변수·함수, 클래스 위 보조 타입 선언 |
