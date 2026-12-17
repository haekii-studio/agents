---
title: 구성 요소와 실행 흐름 (NestJS)
summary: 공통 구성 요소와 실행 흐름 규칙을 NestJS 12(Fastify 5) · Drizzle 코드에 매핑하는 기준입니다.
---

## 계층별 NestJS 구성

| 계층 | 구성 요소 | 구현 규칙 |
| --- | --- | --- |
| 컨텍스트 루트 | `index.ts`, `<context>.facade.ts`, `<context>.module.ts` | `*Facade` 인터페이스, `Symbol` DI 토큰, 공개 DTO, 확장 SPI만 노출합니다. `@Module({ exports })`에도 공개 토큰만 등록합니다. |
| `application` | `*Controller` | `@Controller("api/v1/...")`, `@UseGuards(...)`, `@ValidatedBody`/`@ValidatedQuery`로 검증된 DTO를 받아 `*Service`에 위임합니다. 인라인 Zod 스키마를 선언하지 않습니다. |
| `application` | `*.requests.ts` / `*.views.ts` | 요청 DTO(`createZodDto`)와 응답 View 인터페이스를 전용 파일로 분리합니다. |
| `application` | `*Service` | `@Injectable()`, `TxManager.inWriteTx` / `inReadTx`로 트랜잭션 경계를 엽니다. 같은 컨텍스트의 다른 `*Service`를 직접 주입하지 않고 필요한 `Repository`/`Query` 포트를 조합합니다. |
| `application` | `*Query` | 읽기 전용 조회 포트 인터페이스 + `Symbol` DI 토큰입니다. View 타입은 `*.views.ts` 또는 `*.facade.ts`에서 가져옵니다. |
| `application` | `*ErrorCode` | `shared/error/error-code.ts`의 `ErrorCode` 규격을 따르는 상수 객체입니다. |
| `domain` | `<Aggregate>`, `<Policy>`, `*Repository` | 순수 TypeScript 클래스·함수·인터페이스만 둡니다. NestJS 데코레이터와 Drizzle 타입을 쓰지 않습니다. |
| `infrastructure` | `Drizzle*Repository`, `Drizzle*Query`, 외부 어댑터 | `@Injectable()`로 `domain/*Repository`와 `application/*Query` 포트를 구현합니다. 애그리거트당 `drizzle-<aggregate>.repository.ts` 1파일로 분리합니다. |

## 명시적 `@Inject(...)` 규칙 (`tsx` · `vitest` 호환)

`tsx`(개발 실행)와 `vitest`(단위·통합 테스트)는 esbuild/oxc 기반 변환을 사용하므로 TypeScript의 `emitDecoratorMetadata`(`design:paramtypes`)를 생략합니다.

- 인터페이스(`Symbol` 토큰)뿐 아니라 **같은 모듈의 구체 서비스 클래스(`AuthService`, `Reflector` 등)도 생성자 파라미터에 `@Inject(TokenOrClass)`를 명시**합니다.
- 이 규칙을 지키면 별도 SWC 플러그인 없이 `tsx watch`, `vitest run`, `tsc` 프로덕션 빌드 모두에서 DI가 동일하게 동작합니다.

```ts
@Injectable()
export class OrderFacadeImpl implements OrderFacade {
  constructor(
    @Inject(OrderService) private readonly service: OrderService,
    @Inject(ORDER_QUERY_TOKEN) private readonly query: OrderQuery,
  ) {}
}
```

## 컨텍스트 간 확장 SPI (비순환 의존 유지)

컨텍스트 B가 컨텍스트 A에 이미 의존하는 상황에서 A가 B의 데이터를 집계·확장해야 한다면, A가 B를 import(`forwardRef`)하지 않고 **A 루트에 확장 SPI 레지스트리를 공개**합니다.

1. A 루트(`a.facade.ts`)에 `External*Contributor` 인터페이스와 `External*Registry` 클래스를 정의해 `AModule`에서 export합니다.
2. B(`BModule`)는 `OnModuleInit`에서 A의 레지스트리에 자기 구현체를 등록합니다.
3. 의존 방향은 항상 `B → A` 단방향 DAG로 유지됩니다.
