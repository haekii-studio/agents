---
title: API 설계 (NestJS)
summary: 공통 API 설계 규칙을 NestJS 12 · Fastify 5 · Zod 4 · @nestjs/swagger로 구현하는 기준입니다.
---

## Fastify 5 어댑터와 컨트롤러 구성

- 앱 진입점에서 `NestFactory.create<NestFastifyApplication>(AppModule, new FastifyAdapter())`를 사용합니다.
- 쿠키 인증이 필요하면 `@fastify/cookie`를 등록하고, `reply.setCookie` / `reply.clearCookie`로 HttpOnly 쿠키를 관리합니다.
- 모든 HTTP 컨트롤러는 `@Controller("api/v1/<plural-kebab>")` 접두사를 사용하고, `GET /api/v1/health`는 `{"status": "UP"}`만 반환합니다.
- 상태 변경·삭제 등 본문이 필요 없는 엔드포인트는 `@HttpCode(204)`와 `Promise<void>`를 반환합니다.

## Zod 4 선언적 DTO와 OpenAPI 자동 추출

`class-validator`·`class-transformer` 대신 **Zod 4 스키마 + `createZodDto` + `@ValidatedBody` / `@ValidatedQuery` 데코레이터**로 입력 검증과 OpenAPI 명세를 한 곳에서 관리합니다.

- **Controller·Service 상단에 인라인 `z.object(...)`나 요청/응답 인터페이스를 선언하지 않습니다.**
- 요청 DTO는 기능별 `*.requests.ts`에 `createZodDto(z.object(...))` 클래스로 분리합니다.
- 응답 View DTO는 컨텍스트 `*.views.ts`(또는 루트 `*.facade.ts`)에 분리합니다.
- `@ValidatedBody(DtoClass)`와 `@ValidatedQuery(DtoClass)`는 `ZodValidationPipe`를 적용하는 동시에 Zod 4 내장 `z.toJSONSchema(schema, { target: "openapi-3.0", io: "input", unrepresentable: "any" })`로 Swagger `@ApiBody` / `@ApiQuery` 메타데이터를 자동 등록합니다(`io: "input"`으로 `.default(...)` 필드가 `required`로 오표기되는 것을 막습니다).
- 경로 파라미터 검증에는 `@ValidatedParam("name", enumSchema)`을 사용해 컨트롤러 상단의 별도 파이프 변수나 `parseOrThrow` 호출을 없앱니다.
- 문자열 공백 제거(`.trim()`), 기본값(`.default(...)`), 범위 제한(`.min()`/`.max()`)을 스키마 선언 시점에 처리하고, 다중 쿼리 파라미터는 `normalizeQueryList`로 정규화합니다.
- 검증 실패 시 `ZodError` 이슈 목록을 `BusinessException(CommonErrorCode.INVALID_REQUEST, ..., fieldErrors)`로 변환해 RFC 9457 `errors[]`로 응답합니다.

```ts
// application/item/catalog-item.requests.ts
export class CreateCatalogItemRequest extends createZodDto(
  z.object({
    itemType: z.enum(["skill", "mcp", "bundle"]),
    slug: z.string().trim().min(2).max(64),
    title: z.string().trim().min(1).max(120),
  }),
) {}

// application/item/catalog-item.controller.ts
@Post("items")
@HttpCode(201)
create(
  @CurrentPrincipal() principal: AuthPrincipal,
  @ValidatedBody(CreateCatalogItemRequest) body: CreateCatalogItemRequest,
): Promise<UpsertCatalogItemView> {
  return this.itemService.createItem(body, principal.userId);
}
```

## 커서 페이징 (`CursorSlice`)

- `shared/persistence/cursor.ts`의 `encodeCursor` / `decodeCursor` / `buildCursorSlice`를 사용합니다.
- 쿼리는 항상 `limit(size + 1)`로 조회하고, 정렬 키 마지막에 고유 식별자(`id`)를 포함해 동률 행 누락을 방지합니다.
- 정렬 기준(`sort`)이 다르거나 손상된 커서는 `400 Bad Request`(`COMMON_INVALID_REQUEST`)로 거절합니다.

## OpenAPI 명세 노출과 정적 추출

- `SwaggerModule.createDocument(app, config)`로 OpenAPI 문서를 생성하고 `GET /api/v1/openapi.json`으로 노출합니다.
- 개발 환경(`NODE_ENV !== "production"`)에서만 `SwaggerModule.setup("api/v1/docs", app, doc)`를 활성화합니다.
- DB 연결 없이 계약을 파일로 내보내는 스크립트(`pnpm openapi:export`)를 두어 프론트엔드(`web/`) 타입 계약과 동기화합니다.

## 원시 HTTP 스트림 · MCP 연동 주의사항 (Fastify 5)

`@modelcontextprotocol/sdk`의 `StreamableHTTPServerTransport`나 SSE처럼 Node.js `IncomingMessage` / `ServerResponse`에 직접 응답을 쓰는 핸들러는 반드시 **`reply.hijack()`을 먼저 호출**한 뒤 `req.raw`와 `reply.raw`를 넘깁니다. 그렇지 않으면 Fastify가 응답 완료 후 헤더를 다시 쓰려다 충돌합니다.
