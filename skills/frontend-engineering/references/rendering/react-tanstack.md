---
title: 렌더링과 초기 로딩 (React · TanStack)
summary: Vite 정적 빌드, AppBootGate 스플래시 인계, preloadable 지연 로딩 래퍼와 라우트 loader 병렬 준비 기준입니다.
---

공통 렌더링 방식 선택과 초기 부트·지연 로딩 원칙은 [렌더링과 초기 로딩](index.md)을 따릅니다. React · TanStack 스택에서는 Vite 정적 빌드, 부트 게이트 컴포넌트, `preloadable` 래퍼로 구현합니다.

## 1. 화이트라벨 0ms 부트 스플래시 (`transformIndexHtml` + `dismissBootCover`)

`vite.config.ts`에서 `@haekii-studio/ui/core/boot-cover`의 `createBootCoverMarkup()`과 `createBootInitScript()`를 `transformIndexHtml` (`order: "pre"`)로 삽입합니다. 오버레이(`#hkui-boot-cover`)를 `<div id="root"></div>` 바깥 형제 노드로 두면 React 마운트 시 애니메이션이 끊기지 않습니다.

```ts
// vite.config.ts (발췌)
import type { Plugin } from "vite";
import { createBootCoverMarkup, createBootInitScript } from "@haekii-studio/ui/core/boot-cover";

function bootCoverPlugin(): Plugin {
  const cover = createBootCoverMarkup();
  const initScript = createBootInitScript({ theme: "soft" });
  return {
    name: "app-boot-cover",
    transformIndexHtml: {
      order: "pre",
      handler(html) {
        return html
          .replace(
            "</head>",
            `<script>${initScript}</script><style id="${cover.styleId}">${cover.style}</style></head>`,
          )
          .replace('<div id="root"></div>', `<div id="root"></div>${cover.html}`);
      },
    },
  };
}
```

React 진입점에서는 첫 라우트와 필수 데이터가 준비(`router.subscribe("onResolved")`)된 시점에 `@haekii-studio/ui/core/page-transition`의 `dismissBootCover()`를 호출해 페인트 안정(`whenDrawn`) 후 스플래시와 인라인 스타일을 정리합니다.

```tsx
import { useEffect } from "react";
import type { AnyRouter } from "@tanstack/react-router";
import { dismissBootCover } from "@haekii-studio/ui/core/page-transition";

export function BootCoverController({ router }: { router: AnyRouter }) {
  useEffect(() => {
    let cancelDismiss: (() => void) | null = null;
    const release = () => {
      if (!cancelDismiss) cancelDismiss = dismissBootCover();
    };
    const unsubscribe = router.subscribe("onResolved", release);
    if (router.state.resolvedLocation) release();
    const safety = window.setTimeout(release, 4500);
    return () => {
      unsubscribe();
      window.clearTimeout(safety);
      cancelDismiss?.();
    };
  }, [router]);

  return null;
}
```

- 인증 만료(`401`)처럼 정상적으로 비로그인 상태가 확정된 경우는 `beforeLoad`에서 로그인 라우트로 리다이렉트한 뒤 `onResolved`가 발화하므로 로그인 화면 위로 자연스럽게 걷힙니다.
- 워크스페이스 브랜딩 API가 응답하면 `{ hasCustomLogo, logoUrl, themeColor, title }`을 `localStorage`에 캐시해 재방문 0ms부터 자체 로고를 표시합니다(기본값 폴백으로는 기존 캐시를 덮지 않음).

## 2. `preloadable` 지연 로딩 래퍼

`React.lazy`는 모듈이 이미 네트워크로 내려와 있어도 최초 마운트 때 한 번 `Suspense`로 일시 정지합니다. `preload()`가 완료된 모듈을 메모리에 보관해 두고, 이미 로드된 경우 일반 컴포넌트처럼 바로 그리는 `preloadable` 래퍼를 씁니다.

```tsx
import { createElement, lazy, type ComponentType } from "react";

export function preloadable<P extends object>(load: () => Promise<ComponentType<P>>) {
  let loaded: ComponentType<P> | undefined;
  let pending: Promise<ComponentType<P>> | undefined;

  const preload = () => (pending ??= load().then((component) => (loaded = component)));
  const Lazy = lazy(() => preload().then((component) => ({ default: component })));

  function Preloadable(props: P) {
    return createElement((loaded ?? Lazy) as ComponentType<P>, props);
  }

  return Object.assign(Preloadable, { preload });
}
```

### 라우트 `loader`에서 코드와 데이터 병렬 준비

대형 에디터나 차트 컴포넌트를 사용하는 화면은 라우트 `loader`에서 데이터 조회와 컴포넌트 `preload()`를 `Promise.all`로 함께 실행합니다.

```tsx
import { createFileRoute } from "@tanstack/react-router";
import { preloadable } from "@/shared/lib/preloadable";
import { itemDetailOptions } from "./api/items";
import { ItemDetailPage } from "./ui/ItemDetailPage";

export const RichEditor = preloadable(() =>
  import("@/shared/ui/rich-editor").then((mod) => mod.RichEditor),
);

export const Route = createFileRoute("/_app/items/$id/")({
  loader: ({ context, params }) =>
    Promise.all([
      context.queryClient.ensureQueryData(itemDetailOptions(params.id)),
      RichEditor.preload(),
    ]),
  component: ItemDetailPage,
});
```

- 이렇게 준비하면 화면 전환이 완료된 직후 첫 프레임부터 `RichEditor`가 빈 자리나 `Suspense` 깜빡임 없이 바로 그려집니다.

## 3. SSG 공개 페이지

문서 사이트나 랜딩처럼 검색 노출이 필요한 앱은 Vite 빌드 파이프라인에 라우트별 정적 HTML 생성(프리렌더) 단계를 붙여 정적 파일 그대로 배포합니다. 앱 내부의 업무 화면은 CSR을 유지합니다.
