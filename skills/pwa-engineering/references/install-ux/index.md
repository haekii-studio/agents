---
title: 설치 경험과 환경 분기
summary: 접속 환경 4분류 감지, 하이브리드 원클릭·안내 페이지 동선, 설치 배너 배치와 재노출 억제 기준입니다.
order: 1
icon: download
---

브라우저 메뉴에 숨은 설치 기능은 일반 사용자가 찾기 어렵습니다. 접속 환경을 판별해 원클릭 설치와 단계별 안내를 분기하고, 이미 설치된 스탠드얼론 환경에서는 모든 설치 유도 UI를 숨깁니다.

## 1. 설치 실행 모드와 환경 4분류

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

접속 환경은 아래 4가지로 분류합니다.

| 환경 분류 | 판정 기준 | 사용자 동작 |
| --- | --- | --- |
| 설치 완료 (standalone) | `isStandaloneMode() === true` | 모든 설치 배너·버튼 숨김 |
| 원클릭 설치 가능 | 보관된 `beforeinstallprompt` 이벤트 존재 | `prompt()` 즉시 호출 |
| iOS 수동 설치 | iOS/iPadOS Safari 비설치 상태 | `/install` 안내 페이지 이동 |
| 인앱 브라우저 · 미지원 | 카카오톡·라인·인스타그램 등 인앱 UA 또는 설치 이벤트 미지원 | `/install` 외부 브라우저 열기·안내 이동 |

- iOS/iPadOS 판정 시 데스크톱 모드로 요청하는 iPad(`MacIntel` + `maxTouchPoints > 1`)를 함께 고려합니다.
- 인앱 브라우저는 `KAKAOTALK`, `Line/`, `Instagram`, `FBAN`, `FBAV`, `NAVER(inapp` 같은 토큰으로 식별합니다.

## 2. 하이브리드 설치 동선과 전역 이벤트 보관

`beforeinstallprompt` 이벤트는 브라우저가 초기 로딩 직후 1회만 발행하므로 특정 페이지 컴포넌트 안에서 구독하면 경로 이동 시 사라집니다.

1. 앱 진입 시점의 전역 스토어에서 `beforeinstallprompt`를 수신하고 `event.preventDefault()`를 호출해 보관합니다.
2. 원클릭 설치가 가능한 환경에서는 배너나 버튼 클릭 시 즉시 `deferredPrompt.prompt()`를 호출해 이탈을 줄입니다.
3. `userChoice` 결과를 확인하고, `accepted`이거나 `appinstalled` 이벤트가 발생하면 보관한 이벤트를 비우고 설치 완료 상태로 전환합니다.
4. iOS·인앱 브라우저·미지원 환경에서는 버튼을 눌렀을 때 전용 공개 안내 페이지(`/install`)로 이동합니다.

## 3. 전용 설치 안내 페이지 (`/install`)

`/install`은 로그인 없이 접근 가능한 공개 경로로 둡니다. 팀원이나 외부 사용자에게 주소 하나만 공유해 각자 기기에 맞게 설치를 마칠 수 있게 합니다.

- **원클릭 설치 가능 환경**: 현재 환경 안내와 함께 즉시 설치 버튼을 표시합니다.
- **iOS Safari 비설치 환경**: `1. 하단 또는 상단 공유 버튼 누르기 → 2. 홈 화면에 추가 선택` 2단계 시각 가이드를 제공합니다.
- **인앱 브라우저 환경**: 인앱 브라우저에서는 앱 설치가 제한됨을 알리고, Chrome·Safari로 열기 안내와 현재 주소 복사 버튼을 제공합니다.
- **이미 설치된 환경**: 현재 앱으로 실행 중임을 표시하고 홈(`/`)으로 돌아가는 버튼을 제공합니다.
- **기타 미지원 브라우저**: 브라우저 메뉴에서 설치할 수 있는 일반 안내나 권장 브라우저 정보를 제공합니다.

## 4. 진입점 배치와 재노출 주기

| 진입 위치 | 노출 조건 | 동작 |
| --- | --- | --- |
| 로그인 화면 하단 | 비설치 웹 환경 | 상시 버튼, 하이브리드 설치 동선 실행 |
| 데스크톱 사이드바 하단 | 비설치 + 닫기 유예 만료 | 슬림 배너, 닫기 버튼 제공 |
| 모바일 홈 화면 상단 | 비설치 + 비몰입 화면 + 닫기 유예 만료 | 슬림 배너, 채팅·편집 같은 몰입 화면에서는 숨김 |
| 프로필 · 계정 메뉴 | 비설치 웹 환경 | 상시 항목, 클릭 시 `/install` 이동 또는 즉시 설치 |

- 사용자가 배너 닫기를 누르면 현재 시각을 `localStorage`에 기록하고 **7일간** 배너를 다시 띄우지 않습니다.
- 배너를 닫은 동안에도 로그인 하단과 프로필·계정 메뉴의 상시 진입점은 유지합니다.
- `appinstalled` 이벤트 수신 시 완료 플래그를 기록하고 이후 웹 탭 진입 시에도 불필요한 반복 노출을 억제합니다.
