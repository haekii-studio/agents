---
title: 코드 스타일과 네이밍 (NestJS)
summary: TypeScript strict · ESLint 10 · Prettier · 도메인 모델링 스타일(제어된 가변 클래스 / 불변 Companion 객체)로 NestJS 백엔드 품질을 유지하는 기준입니다.
---

## 코드 품질 도구 역할 분리

| 도구 | 담당 범위 | 설정 위치 | 실행 명령 |
| --- | --- | --- | --- |
| **TypeScript (`tsc`)** | `strict`, `noUncheckedIndexedAccess`, `noImplicitOverride` 타입 검증 | `tsconfig.json` | `pnpm typecheck` |
| **Prettier** | 들여쓰기·줄바꿈·따옴표·후행 쉼표 자동 포맷 | `.prettierrc` | `pnpm exec prettier --check .` |
| **ESLint 10** | 미사용 변수, `any` 경고, 결함 패턴 검사 | `eslint.config.mjs` | `pnpm lint` |
| **Vitest 경계 테스트** | `domain/` 순수성, `shared/` 독립성, 타 컨텍스트 내부 import·인라인 DTO·Service 간 참조·`EntityData<T>`·`TxManager`·`Clock` 위반 자동 차단 | `test/architecture-boundary.spec.ts` | `pnpm test` |

### NestJS ESLint 주의사항 (`consistent-type-imports`)

NestJS는 `emitDecoratorMetadata`로 생성자 주입 타입을 런타임에 참조합니다.

- `@typescript-eslint/consistent-type-imports` 규칙을 켜면 생성자 주입 클래스(`AuthService` 등)가 `import type`으로 바뀌어 런타임 DI가 깨집니다.
- `server/eslint.config.mjs`에서는 `@typescript-eslint/consistent-type-imports: "off"`로 두고, 대신 인터페이스·순수 타입 import에만 개발자가 명시적으로 `import type`을 사용합니다.

## 파일 · 심볼 네이밍

- 파일명은 `kebab-case`를 사용합니다.
- **도메인 모델 파일에는 `.entity.ts`, `.vo.ts`, `.dto.ts` 같은 기술 접미사를 붙이지 않습니다.** 도메인 용어 자체를 파일명으로 씁니다(`user.ts`, `project.ts`, `ontology-node.ts`, `catalog-item.ts`).
- 인프라·애플리케이션 역할 파일에는 역할 접미사를 붙입니다(`*.facade.ts`, `*.controller.ts`, `*.service.ts`, `*.requests.ts`, `*.views.ts`, `*.query.ts`, `*.repository.ts`, `drizzle-*.repository.ts`).
- DI 토큰은 문자열 리터럴 대신 `Symbol` 상수(`export const ONTOLOGY_FACADE_TOKEN = Symbol("ONTOLOGY_FACADE")`)를 사용합니다.
- 프로덕션 식별자는 영문을 따르되, Vitest `describe`/`it` 설명은 검증 의도를 바로 읽을 수 있도록 한국어 문장을 허용합니다.

## 클래스 파일 규율 (1파일 1클래스 · 클래스 최우선)

- 업무 컨텍스트(`modules/*`)의 클래스 파일은 **1파일 1클래스**를 기본으로 합니다.
- 해당 클래스 전용 상수·정규식·헬퍼 함수는 파일 상단에 두지 않고 클래스 내부 `static` / `private static` 멤버로 응집합니다.
- 데코레이터 묶음(`auth.decorators.ts`)이나 공개 계약 인터페이스(`*.facade.ts`)처럼 역할이 다른 요소는 클래스 파일에 섞지 않고 별도 파일로 분리합니다.
- TypeScript 문법상 클래스 내부에 둘 수 없는 보조 `type` / `interface`는 `*.views.ts` / `*.facade.ts`로 분리하거나 **클래스 아래**에 배치해 `import` 직후 `export class`가 먼저 나오도록 유지합니다.
- 예외는 요청 DTO 묶음(`*.requests.ts`)과 `shared/`의 소형 기술 유틸(`clock.ts`, `tx-manager.ts`, `zod-validation.ts`)로 한정합니다.

## 도메인 엔티티 모델링 스타일 (2가지 선택지)

도메인 계층(`domain/`)은 영속성 라이브러리와 무관한 순수 TypeScript로 작성합니다. `private readonly props` 가방 + 기계적 1:1 `get` 래퍼 + `toSnapshot()` 보일러플레이트, `interface`+`class` 동명 선언 병합(`no-unsafe-declaration-merging`), `Proxy` 매직은 쓰지 않습니다.

팀과 프로젝트 성격에 따라 아래 두 스타일 중 **하나를 프로젝트 전역으로 일관되게 선택**합니다.

| 스타일 | 적합 기준 | 상태 전이 방식 |
| --- | --- | --- |
| **선택지 1: 제어된 가변 `class` + `EntityData<T>`** *(기본 권장)* | OOP 도메인 모델(`project.softDelete(now)`)과 Spring Boot 스타일의 일관성을 유지할 때 | 외부 `readonly`, 내부 도메인 메서드(`void`)에서만 상태 변경 |
| **선택지 2: 불변 `interface` + Companion 객체** | `class`·`!:` 없이 함수형 TypeScript 스타일(`Project.softDelete(project, now)`)을 선호할 때 | `readonly` 데이터 타입 + 동명 모듈 객체가 새 객체를 반환 |

### 선택지 1: 제어된 가변 `class` + `EntityData<T>` (기본 권장)

- `shared/domain/entity-data.ts`에 `EntityData<T>`(클래스의 메서드를 제외한 데이터 프로퍼티만 추출)를 둡니다.
- 필드는 클래스 본문에 `readonly x!: Type`으로 **1회만 선언**하고 `private constructor(data: EntityData<Self>)`에서 `Object.assign(this, data)`로 초기화합니다. 필드가 하나라도 빠지면 `tsc`가 컴파일 오류를 발생시킵니다.
- 컬렉션·중첩 객체 필드는 생성자와 내부 변경 시 `Object.freeze([...])` / `Object.freeze(structuredClone(...))`로 방어 복사합니다.
- 생성 진입점은 `static create(...)`(불변식 검증·정규화)와 `static reconstitute(row)`(영속성 복원)로 나눕니다.
- 외부에서는 `readonly`이므로 임의 대입이 컴파일 차단되며, 상태 변경은 의도가 드러나는 메서드(`update()`, `revoke()`, `softDelete()`) 내부의 `private assign(...)`으로만 수행합니다.
- 엔티티에 속한 상수·정규식·검증 헬퍼·정적 연산은 파일 최상단에 흩어 두지 않고 클래스 내부 `static` / `private static` 멤버로 응집합니다(`import` 직후 `export class`가 바로 등장하도록 유지).

```ts
// shared/domain/entity-data.ts
export type EntityData<T> = {
  -readonly [K in keyof T as T[K] extends (...args: never[]) => unknown ? never : K]: T[K];
};

// modules/identity/domain/project/project.ts
export class Project {
  readonly id!: string;
  readonly slug!: string;
  readonly isActive!: boolean;
  readonly updatedAt!: Date;
  readonly deletedAt!: Date | null;

  private constructor(data: EntityData<Project>) {
    Object.assign(this, data);
  }

  static create(params: CreateProjectParams): Project {
    validateProjectFields(params);
    return new Project({ ...params, isActive: true, deletedAt: null });
  }

  static reconstitute(row: EntityData<Project>): Project {
    return new Project(row);
  }

  softDelete(now: Date): void {
    this.assign({ isActive: false, deletedAt: now, updatedAt: now });
  }

  private assign(patch: Partial<EntityData<Project>>): void {
    Object.assign(this, patch);
  }
}
```

### 선택지 2: 불변 `interface` + Companion 객체 (함수형 대안)

- 데이터 구조는 `export interface Project { readonly ... }`로 1회만 선언하고, 생성·검증·상태 전이 함수는 같은 이름의 `export const Project = { create, softDelete, ... }`에 응집합니다.
- 모든 상태 전이는 원본을 바꾸지 않고 새 불변 객체(`{ ...project, ... }`)를 반환합니다.

```ts
export interface Project {
  readonly id: string;
  readonly slug: string;
  readonly isActive: boolean;
  readonly updatedAt: Date;
  readonly deletedAt: Date | null;
}

export const Project = {
  create(params: CreateProjectParams): Project {
    validateProjectFields(params);
    return { ...params, isActive: true, deletedAt: null };
  },

  softDelete(project: Project, now: Date): Project {
    return { ...project, isActive: false, deletedAt: now, updatedAt: now };
  },
};
```
