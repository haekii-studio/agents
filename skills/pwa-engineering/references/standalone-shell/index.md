---
title: 스탠드얼론 셸과 내비게이션
summary: 노치·홈바 safe-area 활성화, 상하단 시스템 바 색상 동기화, 가상 키보드 고정, 뒤로가기 3종과 터치 마감 기준입니다.
order: 2
icon: smartphone
---

브라우저 주소창과 하단 툴바가 사라지는 스탠드얼론 모드에서는 뷰포트, 시스템 바 색상, 가상 키보드, 뒤로가기 제스처를 앱 셸 수준에서 직접 다룹니다.

## 1. 뷰포트와 `safe-area` 활성화

HTML `<head>`의 viewport 메타 태그에 `viewport-fit=cover`와 `interactive-widget=resizes-content`를 선언합니다.

```html
<meta
  name="viewport"
  content="width=device-width, initial-scale=1.0, viewport-fit=cover, interactive-widget=resizes-content"
/>
```

- `viewport-fit=cover`가 빠지면 CSS의 `env(safe-area-inset-top)`, `env(safe-area-inset-bottom)`, `env(safe-area-inset-left)`, `env(safe-area-inset-right)`가 모두 `0px`로 계산됩니다.
- 상단 고정 헤더, 하단 탭바, 하단 입력 컴포저, 풀스크린 모달의 안쪽 여백에 `env(safe-area-inset-*)`를 반영해 노치·다이내믹 아일랜드·홈 인디케이터와 겹치지 않게 합니다.
- 높이는 `100vh` 대신 `100dvh`를 기본으로 사용합니다.

## 2. 상·하단 시스템 바 색상 일체화

테마 전환 시 상단 상태바와 하단 홈바 영역이 본문과 다른 색으로 끊기지 않도록 동기화합니다.

- 라이트·다크 테마 속성이 바뀔 때마다 `<meta name="theme-color">`의 `content` 값을 현재 셸 배경색 토큰과 같은 값으로 갱신합니다.
- `html`, `body`의 배경색을 같은 테마 토큰으로 지정해 바운스 스크롤과 하단 인디케이터 영역의 색상을 일치시킵니다.
- iOS 스탠드얼론 환경에서는 `apple-mobile-web-app-status-bar-style`과 상단 배경 패딩(`env(safe-area-inset-top)`)을 함께 맞춰 상태바 글자 대비가 무너지지 않게 합니다.
- 초기 페인트 깜빡임을 막기 위해 `<head>` 인라인 부트 스크립트에서 저장된 테마에 맞춰 `theme-color`를 즉시 반영합니다.

## 3. 모바일 가상 키보드 대응

가상 키보드가 올라올 때 고정 헤더가 화면 밖으로 밀리거나 입력창이 키보드 뒤에 가려지지 않게 처리합니다.

1. Android 계열 브라우저는 `interactive-widget=resizes-content` 선언으로 레이아웃 뷰포트가 키보드 높이에 맞춰 줄어들게 합니다.
2. `visualViewport`가 필요한 iOS 환경을 위해 `window.visualViewport`의 `resize`와 `scroll` 이벤트를 구독해 실제 가시 높이와 상단 오프셋을 CSS 변수로 동기화합니다.

```ts
const vv = window.visualViewport;
if (vv) {
  const sync = () => {
    const root = document.documentElement;
    root.style.setProperty("--app-vvh", `${vv.height}px`);
    root.style.setProperty("--app-vv-offset-top", `${vv.offsetTop}px`);
    const keyboardHeight = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
    root.style.setProperty("--app-keyboard-inset", `${keyboardHeight}px`);
  };
  vv.addEventListener("resize", sync);
  vv.addEventListener("scroll", sync);
  sync();
}
```

- 채팅·폼 입력 화면은 상단 헤더를 고정하고 스크롤 가능한 본문 영역만 줄어든 높이에 맞춰 배치해 입력창이 키보드 바로 위에 붙게 합니다.
- 키보드가 닫히면 CSS 변수를 `0px`/원래 높이로 즉시 복원합니다.

## 4. 스탠드얼론 뒤로가기 3종 계약

주소창의 뒤로가기 버튼이 없는 환경에서 사용자가 막히거나 앱 밖으로 튕기지 않도록 3가지 규칙을 함께 적용합니다.

| 상황 | 문제 | 적용 규칙 |
| --- | --- | --- |
| 알림·딥링크로 빈 히스토리 진입 | `history.back()` 무반응 또는 앱 종료 | 앱 내부 이동 깊이를 추적해 기록이 없으면 홈(`/`)으로 이동하는 공용 뒤로가기 동작 사용 |
| 모달 · 시트 · 뷰어 열림 | 안드로이드 뒤로가기 스와이프 시 페이지 이탈 | 오버레이 열림 시 `history.pushState`로 상태를 쌓고, `popstate` 수신 시 해당 오버레이만 닫기 |
| 외부 오리진 링크 클릭 | 주소창 없는 PWA 창이 외부 사이트로 덮임 | 외부 링크는 `target="_blank" rel="noopener noreferrer"`로 OS 브라우저 창에서 열기 |

- 오버레이를 UI 닫기 버튼이나 ESC 키로 닫을 때는 자신이 추가한 히스토리 항목을 정리(`history.back()`)해 빈 상태가 스택에 남지 않게 합니다.
- 중첩 오버레이(모달 위 이미지 뷰어 등)는 LIFO 순서로 최상위 항목 하나만 닫습니다.

## 5. 스탠드얼론 터치와 스크롤 마감

- 루트와 독립 스크롤 패널에 `overscroll-behavior: none` 또는 `overscroll-behavior: contain`을 지정해 의도치 않은 당겨서 새로고침과 배경 스크롤 전파를 막습니다.
- 세로 flex 화면(`h-dvh flex flex-col`)에서 상단 가로 스크롤 필터 바(`overflow-x-auto`)와 하단 목록을 함께 둘 때는 필터 바를 `shrink-0` 영역으로 분리하고 목록 컨테이너에 `flex-1 min-h-0 overflow-y-auto`를 적용해 목록이 길어져도 필터 배지가 세로로 눌리지 않게 합니다.
- 하단 탭바, 상단 헤더, 사이드바 내비게이션, 아이콘 버튼 같은 UI 크롬에만 `user-select: none`과 `-webkit-touch-callout: none`을 적용합니다.
- 채팅 메시지, 게시글, 입력창, 코드 블록 같은 콘텐츠 영역은 텍스트 선택과 길게 누르기 복사를 그대로 유지합니다.
- 터치 대상은 최소 `44×44px`의 탭 영역을 확보합니다.
