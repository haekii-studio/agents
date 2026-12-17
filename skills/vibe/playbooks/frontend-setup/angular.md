---
title: 프로젝트 구성 (Angular)
summary: Angular Standalone · Angular Router · Signals · @haekii-studio/ui-angular 디자인 시스템까지 빈 프로젝트가 바로 빌드되도록 세팅하는 절차입니다.
---

라이브러리 목록은 [표준 라이브러리](../../../frontend-engineering/references/standard-libraries/angular.md), 폴더 배치는 [디렉토리 구조](../../../frontend-engineering/references/directory-structure/angular.md), 라우팅과 데이터 조회 규칙은 [라우팅](../../../frontend-engineering/references/routing/angular.md)·[상태 관리와 데이터 흐름](../../../frontend-engineering/references/state-and-data-flow/angular.md)을 따릅니다.

## 1. 워크스페이스 생성과 표준 의존성 설치

Angular CLI로 Standalone 프로젝트를 생성하고 필수 의존성을 추가합니다.

```bash
pnpm dlx @angular/cli new my-app --standalone --routing --style=css --package-manager=pnpm --skip-tests
cd my-app
pnpm add @haekii-studio/ui @haekii-studio/ui-angular tslib
pnpm add -D tailwindcss @tailwindcss/postcss prettier prettier-plugin-tailwindcss eslint @eslint/js typescript-eslint knip
```

- pnpm strict 환경에서 `importHelpers: true` 사용 시 헬퍼 오류(`TS2354`)를 막기 위해 `tslib`를 직접 의존성으로 설치합니다.

## 2. TypeScript · Angular Strict · 경로 별칭 설정

`tsconfig.json`에 TypeScript `strict` 옵션, Angular 템플릿 엄격 검사, `@/*` 별칭을 함께 켭니다. TypeScript 6.0+에서는 `baseUrl` 옵션이 deprecated(`TS5101`)되므로 `baseUrl` 없이 `paths: { "@/*": ["./src/*"] }`만 지정합니다.

```json
{
  "compilerOptions": {
    "strict": true,
    "noImplicitOverride": true,
    "noPropertyAccessFromIndexSignature": true,
    "noImplicitReturns": true,
    "noFallthroughCasesInSwitch": true,
    "isolatedModules": true,
    "target": "ES2022",
    "module": "preserve",
    "paths": {
      "@/*": ["./src/*"]
    }
  },
  "angularCompilerOptions": {
    "enableI18nLegacyMessageIdFormat": false,
    "strictInjectionParameters": true,
    "strictInputAccessModifiers": true,
    "strictTemplates": true
  }
}
```

## 3. Tailwind CSS와 디자인 시스템 받기

1. 루트에 `.postcssrc.json`을 만들어 `@tailwindcss/postcss` 플러그인을 등록합니다.

```json
{
  "plugins": {
    "@tailwindcss/postcss": {}
  }
}
```

2. [디자인 시스템 도입과 갱신](../packages/index.md) 절차에 따라 `@haekii-studio/ui`, `@haekii-studio/ui-angular` 의존성을 확인합니다.
3. `src/styles.css`에 `@haekii-studio/ui-angular/styles.css`와 Tailwind CSS v4(필요 시 레이아웃 보조용)를 연결하고, `src/index.html`의 `<html>`에 `data-hkui-theme="modern"`을 지정합니다.

```css
@import "@haekii-studio/ui-angular/styles.css";
@import "tailwindcss";
```

## 4. 앱 프로바이더 · `pages/` 라우팅 · 데이터 조회 뼈대 구성

`src/app/app.config.ts`에 `HttpClient(withFetch())`와 `Router` 기능을 등록합니다.

```ts
// src/app/app.config.ts
import { provideHttpClient, withFetch } from "@angular/common/http";
import { type ApplicationConfig, provideBrowserGlobalErrorListeners } from "@angular/core";
import { provideRouter, withComponentInputBinding, withViewTransitions } from "@angular/router";
import { routes } from "./app.routes";

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(withFetch()),
    provideRouter(routes, withComponentInputBinding(), withViewTransitions()),
  ],
};
```

`src/app/app.routes.ts`에서 최상위 `pages/<slice>/routes.ts`를 지연 로딩으로 연결하고, 최소 첫 화면과 공통 HTTP 래퍼 뼈대를 만듭니다.

```ts
// src/app/app.routes.ts
import type { Routes } from "@angular/router";

export const routes: Routes = [
  { path: "", loadChildren: () => import("@/pages/home/routes") },
  { path: "**", redirectTo: "" },
];
```

```ts
// src/pages/home/routes.ts
import type { Routes } from "@angular/router";
import { HomePage } from "./home.page";

export default [{ path: "", component: HomePage }] satisfies Routes;
```

```ts
// src/pages/home/home.page.ts
import { Component } from "@angular/core";

@Component({
  selector: "app-home-page",
  template: `<main class="p-6">준비 완료</main>`,
})
export class HomePage {}
```

- 공통 `Api` 래퍼와 `ServerState` 캐시 서비스 구현은 [상태 관리와 데이터 흐름](../../../frontend-engineering/references/state-and-data-flow/angular.md)을 따릅니다.

## 5. API 프록시와 품질 검사 스크립트 등록

루트에 `proxy.conf.json`을 두고 개발 서버 실행 스크립트에 연결합니다.

```json
{
  "/api": {
    "target": "http://localhost:8080",
    "secure": false,
    "changeOrigin": false
  }
}
```

`package.json`에 개발 서버, 프로덕션 빌드, 타입 체크, 린트·포맷 검사 스크립트를 등록합니다. Angular 템플릿 엄격 검사(`strictTemplates`)와 타입 오류를 사전 검출할 수 있도록 `ngc`를 씁니다.

```json
{
  "scripts": {
    "dev": "ng serve --port 5174 --proxy-config proxy.conf.json",
    "build": "ng build",
    "typecheck": "ngc -p tsconfig.app.json --noEmit",
    "lint": "eslint .",
    "format:check": "prettier --check .",
    "check": "pnpm typecheck && pnpm lint && pnpm format:check && pnpm build"
  }
}
```

- ESLint·Prettier 설정에서 `dist/`, `.angular/`를 제외합니다.

## 6. 스킬 설치와 `AGENTS.md` 연결

프론트엔드 단독 저장소라면 프로젝트 스코프에 스킬을 설치하고 [에이전트 컨텍스트 구성](../agent-context/index.md) 절차에 따라 `AGENTS.md`와 `CLAUDE.md`를 만듭니다.

```bash
npx skills add haekii-studio/agents --skill vibe lean-sdlc frontend-engineering
npx skills add haekii-studio/ui --skill haekii-ui
```

## 7. 동작 확인

```bash
pnpm check
pnpm dev
```

`pnpm check`가 경고·오류 없이 통과하고, 개발 서버에서 첫 화면 렌더링, 디자인 토큰 적용, `/api` 프록시 응답이 정상 동작하는지 확인합니다.
