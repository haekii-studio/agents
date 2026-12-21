---
title: 라우팅과 화면 전환 (React · TanStack)
summary: TanStack Router의 intent preload, 지연 진행 막대, 이동 중 경로 반영, 주소 마스킹 구현 기준입니다.
---

공통 리소스 주소 계약과 전환·마스킹 원칙은 [라우팅과 화면 전환](index.md)을 따릅니다. React · TanStack 스택에서는 TanStack Router의 파일 라우팅, `defaultViewTransition`, `mask` 기능으로 구현합니다.

## 1. 라우터 기본 설정

라우터는 준비 결과를 자체 캐싱하지 않고(`defaultGcTime: 0`, `defaultPreloadStaleTime: 0`), 데이터 수명은 TanStack Query 캐시가 단일 원본으로 관리하게 둡니다.

```tsx
import { createRouter } from "@tanstack/react-router";
import type { QueryClient } from "@tanstack/react-query";
import { routeTree } from "./routeTree.gen";

export const createAppRouter = (queryClient: QueryClient) =>
  createRouter({
    routeTree,
    context: { queryClient },
    defaultPreload: "intent",
    defaultPreloadStaleTime: 0,
    defaultGcTime: 0,
    // 다음 화면 준비가 끝날 때까지 이전 화면을 유지하고,
    // 150ms 이상 지연될 때만 루트의 PageProgress가 브라우저 최상단 진행 막대를 띄웁니다.
    defaultPendingMs: Infinity,
    // 본문 영역([data-hkui-transition-content])만 교차 페이드하고,
    // 독립 인증 화면·동작 줄이기·열린 모달/부트 스플래시 중에는 전환을 건너뜁니다.
    defaultViewTransition: {
      types: ({ fromLocation, toLocation, pathChanged }) => {
        if (!fromLocation || !pathChanged) return false;
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
        if (!CSS.supports("selector(:active-view-transition-type(hkui-content))")) return false;
        if (document.getElementById("hkui-boot-cover") || document.querySelector("dialog[open]")) {
          return false;
        }
        if (fromLocation.pathname === "/login" || toLocation.pathname === "/login") return false;
        if (document.documentElement.matches(":active-view-transition")) return false;
        return ["hkui-content"];
      },
    },
    // 마스킹된 대화상자 주소를 새로고침하면 독립 대상 페이지로 엽니다.
    unmaskOnReload: true,
  });
```

- 라우트 `loader`에서 데이터를 미리 적재할 때는 개별 요청 실패가 화면 진입 자체를 막지 않도록 `ensureQueryData`를 조용히 감싸는 헬퍼(`prefetchQuiet`)를 사용합니다.

## 2. 문서 전역 Intent Prefetch

앱 셸 최상위에서 문서 수준 `pointerover`·`focusin` 이벤트를 한 번만 등록해, 일반 `<a href>`로 그려진 모든 내부 링크를 미리 준비합니다.

```ts
import { useEffect } from "react";
import { useRouter } from "@tanstack/react-router";

const PRELOAD_COOLDOWN_MS = 10_000;

export function useIntentPreload() {
  const router = useRouter();

  useEffect(() => {
    const preparedAt = new Map<string, number>();

    const onIntent = (event: Event) => {
      const link = (event.target as Element | null)?.closest?.("a[href]");
      const href = link?.getAttribute("href");
      if (
        !href ||
        !href.startsWith("/") ||
        href.startsWith("//") ||
        link?.hasAttribute("download") ||
        link?.getAttribute("target") === "_blank"
      ) {
        return;
      }
      const path = href.split(/[?#]/, 1)[0];
      if (path === window.location.pathname || path === "/login" || path.startsWith("/api/")) {
        return;
      }
      const now = Date.now();
      if (now - (preparedAt.get(href) ?? 0) < PRELOAD_COOLDOWN_MS) return;
      preparedAt.set(href, now);
      void router.preloadRoute({ to: href as never }).catch(() => undefined);
    };

    document.addEventListener("pointerover", onIntent, { passive: true });
    document.addEventListener("focusin", onIntent);
    return () => {
      document.removeEventListener("pointerover", onIntent);
      document.removeEventListener("focusin", onIntent);
    };
  }, [router]);
}
```

## 3. 뷰포트 최상단 지연 진행 막대와 이동 중 주소

- **진행 막대 (`RouteProgressBar`)**: 본문 카드 내부가 아니라 루트 라우트(`__root.tsx`)에 `@haekii-studio/ui-react`의 `PageProgress`를 1회 마운트합니다. `PageProgress`가 `150ms` 임계·`280ms` 최소 유지·완료 스윕·부트 스플래시 중 억제·스크린 리더 `role="status"`를 내부에서 처리합니다.

```tsx
import { useRouterState } from "@tanstack/react-router";
import { PageProgress } from "@haekii-studio/ui-react";

export function RouteProgressBar() {
  const moving = useRouterState({
    select: (s) =>
      s.status === "pending" &&
      Boolean(s.resolvedLocation) &&
      s.location.href !== s.resolvedLocation?.href,
  });

  return <PageProgress active={moving} label="다음 화면을 불러오는 중입니다." />;
}
```

- 앱 셸 본문 래퍼에는 `data-hkui-transition-content`와 `overflow: clip`을 두고, 모바일 하단 플로팅 글래스 바에는 `data-hkui-transition-pin="bar"`(검색 원형 버튼은 `"action"`)을 붙여 본문 교차 페이드 중에도 고정되게 합니다.

- **이동 중 주소 (`usePendingPathname`)**: 사이드바 선택 표시는 `usePendingPathname() ?? pathname`으로 계산해 누르는 즉시 옮기고, 페이지 헤더 경로(브레드크럼)는 확정된 `pathname`을 따릅니다.

```ts
import { useRouterState } from "@tanstack/react-router";

export function usePendingPathname() {
  return useRouterState({
    select: (s) =>
      s.status === "pending" &&
      s.resolvedLocation &&
      s.location.pathname !== s.resolvedLocation.pathname
        ? s.location.pathname
        : undefined,
  });
}
```

## 4. 라우팅 마스크 (`useOpenPanel` · `usePanel`)

목록 주소에 `?panel=<대상 주소>` 쿼리를 달고 TanStack Router의 `mask` 옵션으로 주소창에만 대상 주소를 노출합니다. 패널 열기·닫기·크게 보기 로직은 공용 훅(`shared/lib/panel.ts`) 한 곳에 모읍니다.

```ts
import { useLocation, useNavigate, useRouter } from "@tanstack/react-router";

const PANEL_KEY = "panel";
const MARK_KEY = "panelOrigin";
const ROOT_ENTRY = "opened-here";

export function useOpenPanel(isMobile: boolean) {
  const navigate = useNavigate();
  const location = useLocation();

  return (href: string, options?: { surface?: "dialog" | "page"; replace?: boolean }) => {
    const search = location.search as Record<string, unknown>;
    const inPanel = typeof search[PANEL_KEY] === "string";

    if (isMobile || options?.surface === "page") {
      void navigate({ href, replace: options?.replace });
      return;
    }

    const [pathname, rawQuery = ""] = href.split("?");
    const targetSearch = Object.fromEntries(new URLSearchParams(rawQuery));
    const marker = inPanel ? (location.state as Record<string, unknown>)[MARK_KEY] : ROOT_ENTRY;

    void navigate({
      // 대화상자 내부 이동은 같은 마스킹 이력을 replace해 닫기 시 한 번에 목록으로 복귀
      replace: inPanel || Boolean(options?.replace),
      to: location.pathname,
      search: { ...search, [PANEL_KEY]: href },
      state: { [MARK_KEY]: marker } as never,
      mask: {
        to: pathname,
        search: targetSearch as never,
        state: { [MARK_KEY]: marker } as never,
      },
      resetScroll: false,
    });
  };
}

export function usePanel() {
  const router = useRouter();
  const navigate = useNavigate();
  const location = useLocation();
  const { [PANEL_KEY]: raw, ...rest } = location.search as Record<string, unknown>;
  const href = typeof raw === "string" && raw.startsWith("/") ? raw : undefined;
  const openedHere = (location.state as Record<string, unknown>)[MARK_KEY] === ROOT_ENTRY;

  return {
    href,
    /** 대화상자 닫기: 여기서 열었으면 히스토리 뒤로 복귀, 아니면 패널 쿼리만 제거 */
    close: (fallbackHref?: string) => {
      if (href && openedHere) return router.history.back();
      if (!href && fallbackHref) return void navigate({ href: fallbackHref, replace: true });
      return void navigate({ to: location.pathname, search: rest as never, replace: true });
    },
    /** 크게 보기 또는 저장 완료: 독립 대상 페이지로 replace */
    expand: (nextHref = href) => {
      if (nextHref) void navigate({ href: nextHref, replace: true });
    },
  };
}
```

- 메모리 히스토리로 실행하는 테스트나 플레이그라운드에서도 `window.history`를 직접 만지지 않고 `router.history.back()`을 사용해 동일하게 동작하게 합니다.
