---
title: 데이터 접근 (NestJS · Drizzle)
summary: 공통 데이터 접근 규칙을 PostgreSQL 17 · Drizzle ORM · AsyncLocalStorage 트랜잭션 매니저로 구현하는 기준입니다.
---

## 스키마와 버전 관리 SQL 마이그레이션

- Drizzle 테이블 정의는 `src/shared/persistence/schema.ts`에 두고, 실제 스키마 변경은 `drizzle/0001_initial.sql`처럼 번호순 SQL 마이그레이션 파일로만 수행합니다.
- 프로덕션 기동 시 `drizzle-kit push` 같은 자동 DDL 동기화를 금지합니다.
- 마이그레이션 실행기(`src/shared/persistence/migrate.ts`)는 `_den_migrations` 등 이력 테이블에 파일별 SHA-256 체크섬을 기록해, 이미 적용된 마이그레이션이 수정되면 즉시 중단합니다.
- 확장 기능(`pgcrypto`, `pg_trgm`, `vector`), 부분 유니크 인덱스(`WHERE deleted_at IS NULL`), GIN 인덱스는 SQL 마이그레이션에 명시합니다.

## 경량 CQRS와 `TxManager`

Spring의 `@Transactional` 대신 `AsyncLocalStorage` 기반 `DrizzleTxManager`로 `application` Service에 트랜잭션 경계를 둡니다.

```ts
export interface TxManager {
  inWriteTx<T>(fn: () => Promise<T>): Promise<T>;
  inReadTx<T>(fn: () => Promise<T>): Promise<T>;
  current(): DbExecutor;
}
```

- **쓰기 경로**: `tx.inWriteTx(() => ...)` 안에서 `domain/*Repository`를 호출합니다. PostgreSQL 제약 위반 코드(`23505` 유일성, `23503` 외래키)는 `inWriteTx` 경계에서 `BusinessException(CommonErrorCode.CONFLICT)`로 변환합니다.
- **읽기 경로**: `tx.inReadTx(() => ...)`는 PostgreSQL `accessMode: "read only"` 트랜잭션을 열어 조회 도중 실수로 상태를 변경하지 못하게 막습니다. 이미 열린 `read only` 트랜잭션 안에서 `inWriteTx`가 중첩 호출되면 즉시 오류를 발생시켜 오용을 조기 차단합니다.
- **긴 외부 I/O 격리**: 외부 HTTP 호출, Git 클론, 파일 디스크 저장, LLM 스트리밍은 절대 DB 트랜잭션 안에 넣지 않습니다. NestJS 코어는 공식 `@Transactional()` 데코레이터를 제공하지 않으며, 명시적 콜백(`inWriteTx`/`inReadTx`)은 외부 I/O와 DB 경계를 코드 블록으로 드러내고 순수 단위 테스트·ESLint 마찰을 없애는 기본 표준입니다.
- **경계 테스트 강제**: `infrastructure/drizzle-*.(repository|query).ts`에서 `DRIZZLE_DB_TOKEN`을 직접 주입하지 않고 `TX_MANAGER_TOKEN`만 사용하도록 `architecture-boundary.spec.ts`로 검증합니다.

## Repository와 Query 구현 (`infrastructure/`)

| 구분 | 포트 위치 | 구현체 네이밍 | 반환 모델 |
| --- | --- | --- | --- |
| 명령 (쓰기) | `domain/*Repository` | `infrastructure/drizzle-*.repository.ts` | 도메인 애그리거트(`Entity`) |
| 조회 (읽기) | `application/*Query` | `infrastructure/drizzle-*.query.ts` | 읽기 전용 `*View` / `CursorSlice<T>` |

- `Drizzle*Query`는 도메인 클래스를 거치지 않고 필요한 컬럼만 `select({...})`로 읽어 View DTO로 바로 매핑합니다.
- `inArray(col, ids)` 호출 전에는 반드시 빈 배열 여부를 확인해 빈 입력이면 DB 쿼리 없이 즉시 빈 컬렉션/`Map`을 반환합니다.
- 계층·그래프 영향도 탐색이 필요하면 Drizzle의 `sql` 파라미터 바인딩으로 PostgreSQL `WITH RECURSIVE`를 작성하되, `visited_ids` 배열 조건(`NOT (id = ANY(visited_ids))`)으로 순환 참조 무한 루프를 차단합니다.

## 시간과 `Clock`

- 발생 시점 컬럼은 항상 `timestamp("...", { withTimezone: true })`(`timestamptz`)로 저장하고 API 응답에서는 `.toISOString()`(UTC)으로 직렬화합니다.
- `shared/domain/clock.ts`의 `Clock` 인터페이스(`CLOCK_TOKEN`)를 전역 주입하고, 테스트에서는 `FixedClock`으로 시간을 제어합니다.
