---
title: 설치 경험과 환경 분기
summary: 접속 환경 5분류 감지(이미 설치됨 포함), 하이브리드 원클릭·애니메이션 안내 페이지 동선, 컴팩트 설치 배너와 재노출 억제 기준입니다.
order: 1
icon: download
---

브라우저 메뉴에 숨은 설치 기능은 일반 사용자가 찾기 어렵습니다. 접속 환경을 판별해 원클릭 설치·이미 설치됨·단계별 애니메이션 안내를 분기하고, 이미 설치된 스탠드얼론 환경에서는 모든 설치 유도 UI를 숨깁니다.

## 1. 설치 실행 모드와 환경 5분류

스탠드얼론 실행 여부는 단일 유틸리티 함수로 판정합니다. 표준 미디어 쿼리와 iOS 구형 프로퍼티를 함께 검사합니다.

```ts
export function isStandaloneMode(): boolean {
  if (typeof window === "undefined") return false;
  const mediaStandalone = window.matchMedia("(display-mode: standalone)").matches;
  const iosStandalone = Boolean(
    (navigator as Navigator & { standalone?: boolean }).standalone,
  );
  return mediaStandalone || iosStandalone;
}
```

접속 환경은 아래 5가지 우선순위로 분류합니다.

| 환경 분류 | 판정 기준 | 사용자 동작 |
| --- | --- | --- |
| 설치 완료 (`standalone`) | `isStandaloneMode() === true` | 모든 설치 배너·버튼 숨김 |
| 인앱 브라우저 (`in_app_browser`) | 카카오톡·라인·인스타·페이스북·네이버·Android `wv` UA | `/install` 인앱 탈출 안내 (Chrome `intent://` + 주소 복사) |
| 원클릭 설치 가능 (`prompt_ready`) | 보관된 `beforeinstallprompt` 이벤트 존재 | `prompt()` 즉시 호출 |
| 이미 설치됨 (`installed_in_browser`) | `navigator.getInstalledRelatedApps()`의 `platform: "webapp"` 일치 또는 설치 완료 플래그 | 홈·사이드바 배너 숨김, `/install`에서 ‘이미 설치됨 · 앱에서 열기’ 안내 |
| 수동 설치 (`manual_guide`) | iOS/iPadOS Safari 또는 `beforeinstallprompt` 미발행 Android·PC 브라우저 | `/install` 기기별 애니메이션 가이드 |

- iOS/iPadOS 판정 시 데스크톱 모드로 요청하는 iPad(`MacIntel` + `maxTouchPoints > 1`)를 함께 고려합니다.
- 인앱 브라우저는 `KAKAOTALK`, `Line/`, `Instagram`, `FBAN`, `FBAV`, `NAVER(inapp`, Android `; wv)` 같은 토큰으로 식별합니다.
- `installed_in_browser` 감지를 위해 웹 앱 매니페스트에 자기 자신을 가리키는 `related_applications` (`platform: "webapp"`) 항목을 함께 선언합니다.

## 2. 하이브리드 설치 동선과 전역 이벤트 보관

`beforeinstallprompt` 이벤트는 브라우저가 초기 로딩 직후 1회만 발행하므로 특정 페이지 컴포넌트 안에서 구독하면 경로 이동 시 사라집니다.

1. 앱 진입 시점의 전역 스토어에서 `beforeinstallprompt`를 수신하고 `event.preventDefault()`를 호출해 보관합니다.
2. 초기화 직후 `navigator.getInstalledRelatedApps()`를 비동기로 조회해, `platform: "webapp"` 항목이 반환되면 `installed_in_browser` 상태로 전환하고 설치 완료 플래그를 기록합니다.
3. `beforeinstallprompt`가 다시 수신되면 사용자가 앱을 삭제한 뒤 재방문한 경우이므로 기존 설치 완료 플래그를 해제하고 `prompt_ready` 상태로 복귀합니다.
4. 원클릭 설치가 가능한 환경에서는 배너나 버튼 클릭 시 즉시 `deferredPrompt.prompt()`를 호출해 이탈을 줄입니다.
5. `userChoice` 결과를 확인하고, `accepted`이거나 `appinstalled` 이벤트가 발생하면 보관한 이벤트를 비우고 설치 완료 상태로 전환합니다.
6. 인앱 브라우저·이미 설치됨·수동 설치 환경에서는 버튼을 눌렀을 때 전용 공개 안내 페이지(`/install`)로 이동합니다.

## 3. 전용 설치 안내 페이지 (`/install`)

`/install`은 로그인 없이 접근 가능한 공개 경로로 둡니다. 팀원이나 외부 사용자에게 주소 하나만 공유해 각자 기기에 맞게 설치를 마칠 수 있게 합니다.

- **기기 전환 탭 제공**: 상단에 `iPhone · Safari` · `이미 설치됨` · `Android` · `인앱 브라우저` · `PC` 전환 탭을 두어, Android나 PC 사용자도 iOS 등 다른 기기 안내를 바로 확인·공유할 수 있게 합니다. `standalone` 상태에서도 접힘 토글로 타 기기 안내를 열람할 수 있게 둡니다.
- **애니메이션 인포그래픽 가이드**: 텍스트 나열 대신 경량 SVG/CSS 루프 애니메이션으로 실제 버튼 위치 하이라이트·탭 리플·시트/팝업 전환·홈 화면 아이콘 생성을 보여 줍니다. `prefers-reduced-motion: reduce` 환경에서는 자동 루프를 멈추고 단계 버튼으로 직접 넘겨 볼 수 있게 합니다.
- **원클릭 설치 가능 환경**: 현재 환경 안내와 함께 즉시 설치 버튼을 표시합니다.
- **이미 설치됨 환경**: 이미 앱이 설치되어 있음을 알리고 `웹으로 계속 쓰기` 버튼과 접힘식 재설치 안내를 표시합니다.
- **인앱 브라우저 환경**: 인앱 브라우저에서는 앱 설치가 제한됨을 알리고, Android에서는 `Chrome으로 바로 열기`(`intent://`)를 우선 제공하며, 외부 브라우저 주소창에 붙여넣기용 **주소 복사** 버튼을 함께 둡니다.
- **주소 복사 버튼 노출 제약**: **`주소 복사`는 인앱 브라우저 탭에서만 노출합니다.** 일반 브라우저(`installed_in_browser` · `manual_guide` · `ios_safari`)에서 주소 복사 버튼을 두면 방금 연 `/install` 페이지를 제자리 복사하게 되어 사용자를 혼란스럽게 하므로 금지합니다.
- **기타 수동 설치 브라우저**: 브라우저 메뉴의 `앱 설치` 경로 애니메이션과 함께 `메뉴에 '앱 열기'가 보이면 이미 설치된 상태`임을 안내합니다.

## 4. 진입점 배치와 재노출 주기

| 진입 위치 | 노출 조건 | 동작 |
| --- | --- | --- |
| 로그인 화면 하단 | 비설치 웹 환경 | 상시 버튼, 하이브리드 설치 동선 실행 |
| 데스크톱 사이드바 하단 | 비설치 + 미감지(`!installed_in_browser`) + 닫기 유예 만료 | 슬림 배너, 닫기 버튼 제공 |
| 모바일 홈 화면 상단 | 비설치 + 미감지(`!installed_in_browser`) + 비몰입 화면 + 닫기 유예 만료 | **1줄 컴팩트 스트립(~44px)**, 채팅·편집 같은 몰입 화면에서는 숨김 |
| 프로필 · 계정 메뉴 | `!standalone` 웹 환경 | 상시 단일 항목 (`installed_in_browser` 시 `앱에서 열기 안내`, 미설치 시 `앱으로 설치`) |

- **고정 헤더 비침 방지**: 모바일 상단 고정 헤더 배경이 반투명 그라데이션이면 스크롤 시 설치 배너나 본문 텍스트가 헤더 뒤로 비쳐 겹치므로 불투명 표면 배경을 사용합니다.
- **하단 탭바 중복 배치 금지**: 모바일 하단 탭바(프로필 아바타 등) 내부에 설치 링크를 중복 넣지 않고, 더보기 시트 내부에만 단일 항목으로 배치합니다.
- 사용자가 배너 닫기를 누르면 현재 시각을 `localStorage`에 기록하고 **7일간** 배너를 다시 띄우지 않습니다.
- 배너를 닫은 동안에도 로그인 하단과 프로필·계정 메뉴의 상시 진입점은 유지합니다.
- `appinstalled` 이벤트 수신 또는 `getInstalledRelatedApps()` 감지 시 완료 플래그를 기록하고 홈·사이드바 배너 노출을 억제합니다.
