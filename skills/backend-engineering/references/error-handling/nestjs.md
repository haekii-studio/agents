---
title: 에러 처리 (NestJS)
summary: 공통 에러 처리 규칙을 NestJS 12 · Fastify 5 전역 예외 필터와 AsyncLocalStorage로 구현하는 기준입니다.
---

## 예외와 에러 코드 구성 (`shared/error`, `shared/domain`)

- `ErrorCode` 인터페이스: `{ code: string; httpStatus: number; defaultMessage: string }` 형태로 정의합니다.
- `CommonErrorCode`: `COMMON_INVALID_REQUEST`, `COMMON_UNAUTHORIZED`, `COMMON_FORBIDDEN`, `COMMON_NOT_FOUND`, `COMMON_CONFLICT`, `COMMON_INTERNAL_ERROR`를 제공합니다.
- `BusinessException`: `application` 계층 유스케이스 오류에 사용하며, 필요 시 `fieldErrors` 배열을 동반합니다.
- `DomainRuleViolation`: `shared/domain/`에 두는 순수 예외입니다. `domain/` 계층은 HTTP 상태 코드나 `ErrorCode`를 참조하지 않고 `DomainRuleViolation`만 던집니다.

## 요청 추적 (`traceId`)과 Fastify 훅

Fastify 인스턴스의 `onRequest` 훅에서 `AsyncLocalStorage<string>`으로 요청별 `traceId`를 격리합니다.

```ts
export function registerTraceIdHook(fastify: FastifyInstance): void {
  fastify.addHook("onRequest", (req, reply, done) => {
    const incoming = Array.isArray(req.headers["x-trace-id"])
      ? req.headers["x-trace-id"][0]
      : req.headers["x-trace-id"];
    const traceId = incoming?.trim() || crypto.randomUUID();
    reply.header("X-Trace-Id", traceId);
    traceStorage.run(traceId, () => done());
  });
}
```

## 전역 예외 필터 (`ProblemDetailsExceptionFilter`)

`@Catch()` 전역 필터에서 모든 예외를 `application/problem+json; charset=utf-8`과 `X-Trace-Id` 헤더로 직렬화합니다.

| 예외 유형 | HTTP 상태 | `code` | 로그 레벨 |
| --- | :---: | --- | --- |
| `BusinessException` | `errorCode.httpStatus` | `errorCode.code` | `409`만 `warn`, 그 외 `4xx` 생략 |
| `DomainRuleViolation` | `400` | `COMMON_INVALID_REQUEST` | 생략 |
| `ZodError` | `400` | `COMMON_INVALID_REQUEST` (`errors[]` 포함) | 생략 |
| NestJS `HttpException` | `exception.getStatus()` | 상태별 `COMMON_*` 매핑 | `5xx`만 `error` |
| 처리되지 않은 예외 | `500` | `COMMON_INTERNAL_ERROR` | `error` (스택 + `traceId`) |

### Fastify 5 `setNotFoundHandler` 충돌 주의

NestJS 12 `FastifyAdapter`는 `app.init()` 시점에 자체 `notFoundHandler`를 등록해 404를 `NotFoundException`으로 던지고 전역 예외 필터로 보냅니다.

- 앱 초기화 전에 `fastify.setNotFoundHandler(...)`를 직접 호출하면 Fastify 5에서 `Not found handler already set for Fastify instance with prefix: '/'` 오류가 발생합니다.
- 단일 컨테이너 SPA 폴백(`index.html`)이 필요하면 `setNotFoundHandler` 대신 `ProblemDetailsExceptionFilter`에서 비-API(`/api/*`, `/mcp*` 제외) `404 GET` 요청일 때만 정적 `index.html`을 반환합니다.
