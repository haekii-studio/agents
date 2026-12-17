---
title: 프로젝트 구성 (React · TanStack)
summary: Vite · React · TanStack Router · TanStack Query · @haekii-studio/ui-react 디자인 시스템까지 빈 프로젝트가 바로 빌드되도록 세팅하는 절차입니다.
---

라이브러리 목록은 [표준 라이브러리](../../../frontend-engineering/references/standard-libraries/react-tanstack.md), 폴더 배치는 [디렉토리 구조](../../../frontend-engineering/references/directory-structure/react-tanstack.md), 라우팅과 데이터 조회 규칙은 [라우팅](../../../frontend-engineering/references/routing/react-tanstack.md)·[상태 관리와 데이터 흐름](../../../frontend-engineering/references/state-and-data-flow/react-tanstack.md)을 따릅니다.

## 1. 프로젝트 초기화와 표준 의존성 설치

빈 폴더에서 패키지를 초기화하고 필수 런타임·개발 의존성을 설치합니다.

```bash
pnpm init
pnpm add react react-dom @tanstack/react-router @tanstack/react-query @haekii-studio/ui @haekii-studio/ui-react
pnpm add -D vite @vitejs/plugin-react @tanstack/router-plugin tailwindcss @tailwindcss/vite typescript @types/react @types/react-dom @types/node eslint @eslint/js typescript-eslint eslint-plugin-react-hooks prettier prettier-plugin-tailwindcss knip
```

- `package.json`에 `"type": "module"`을 지정하고, Node.js 버전(`engines.node`)과 `packageManager` 필드를 고정합니다.

## 2. TypeScript와 Vite 설정

`tsconfig.json`에 `strict` 모드와 `@/*` 경로 별칭을 설정합니다.

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "jsx": "react-jsx",
    "strict": true,
    "noEmit": true,
    "types": ["vite/client"],
    "paths": {
      "@/*": ["./src/*"]
    }
  },
  "include": ["src", "vite.config.ts"]
}
```

`vite.config.ts`에서 TanStack Router 플러그인이 `src/pages`를 읽도록 연결하고, FSD 세그먼트를 라우트 스캔에서 제외합니다. 백엔드 API가 있다면 `server.proxy`도 함께 둡니다.

```ts
import path from "node:path";
import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [
    tanstackRouter({
      target: "react",
      autoCodeSplitting: true,
      routesDirectory: "./src/pages",
      generatedRouteTree: "./src/app/router/routeTree.gen.ts",
      indexToken: "page",
      routeFileIgnorePattern: "^(ui|api|model|lib|config|index\\.ts)$",
    }),
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: "http://localhost:8080",
        changeOrigin: false,
      },
    },
  },
});
```

## 3. 디자인 시스템(`@haekii-studio/ui-*`)과 전역 스타일 연결

1. [디자인 시스템 도입과 갱신](../packages/index.md) 절차에 따라 `@haekii-studio/ui`, `@haekii-studio/ui-react` 의존성을 확인합니다.
2. `src/app/styles/index.css`에 `@haekii-studio/ui-react/styles.css`와 Tailwind CSS v4(필요 시 레이아웃 보조용)를 연결합니다.

```css
@import "@haekii-studio/ui-react/styles.css";
@import "tailwindcss";
```

3. `index.html`의 `<html>`에 `data-hkui-theme="modern"`과 `data-hkui-color-scheme="light"`(또는 시스템 기본)를 선언합니다.

## 4. 라우터 · 데이터 조회 도구 · 첫 화면 뼈대 구성

최소 실행 골격(`index.html`, `src/shared/api/http.ts`, `src/app/router/router.ts`, `src/app/main.tsx`, `src/pages/__root.tsx`, `src/pages/page.tsx`)을 만듭니다.

```html
<!-- index.html -->
<!doctype html>
<html lang="ko" data-hkui-theme="modern">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>App</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/app/main.tsx"></script>
  </body>
</html>
```

```ts
// src/shared/api/http.ts
export async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: "include",
    headers: { "Content-Type": "application/json", ...init?.headers },
    ...init,
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export const api = {
  get: <T>(url: string, init?: RequestInit) => request<T>(url, { ...init, method: "GET" }),
};
```

```ts
// src/app/router/router.ts
import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, retry: 1 },
  },
});

export const router = createRouter({
  routeTree,
  context: { queryClient },
  defaultPreload: "intent",
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
```

```tsx
// src/app/main.tsx
import { QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "@tanstack/react-router";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { queryClient, router } from "./router/router";
import "./styles/index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
);
```

```tsx
// src/pages/__root.tsx
import type { QueryClient } from "@tanstack/react-query";
import { Outlet, createRootRouteWithContext } from "@tanstack/react-router";

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  component: () => <Outlet />,
});
```

```tsx
// src/pages/page.tsx
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  component: HomePage,
});

function HomePage() {
  return <main className="p-6">준비 완료</main>;
}
```

- 라우트 선조회 헬퍼(`ensure` · `prime`)와 캐시 키 패턴은 [상태 관리와 데이터 흐름](../../../frontend-engineering/references/state-and-data-flow/react-tanstack.md)을 따릅니다.

## 5. 코드 품질 스크립트 등록

`package.json`에 빌드와 검사 스크립트를 등록합니다.

```json
{
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "typecheck": "tsc --noEmit",
    "lint": "eslint .",
    "format:check": "prettier --check .",
    "knip": "knip",
    "check": "pnpm build && pnpm typecheck && pnpm lint && pnpm format:check && pnpm knip"
  }
}
```

- `routeTree.gen.ts`는 `vite build`(또는 `vite dev`) 시점에 생성되므로, `check` 스크립트는 `build`를 `typecheck`보다 먼저 실행합니다.
- ESLint·Prettier·Knip 설정에서 `src/app/router/routeTree.gen.ts`, `dist/`를 제외합니다.
- `.env.example`을 만들고 `.env`와 `dist/`를 `.gitignore`에 추가합니다.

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

`src/app/router/routeTree.gen.ts`가 생성되고, `pnpm check`가 경고 없이 통과하며, 개발 서버에서 첫 화면과 디자인 토큰이 정상 표시되는지 확인합니다.
