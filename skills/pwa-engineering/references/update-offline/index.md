---
title: 서비스 워커 업데이트와 오프라인 전략
summary: 사용자 확인 기반 플로팅 업데이트 배너, 실속형 오프라인 UX, 보안 중심 캐시 경계 기준입니다.
order: 3
icon: refresh-cw
---

사용자가 문서를 편집하거나 메시지를 입력하는 중에 화면이 강제로 새로고침되면 작업 내용을 잃습니다. 새 배포는 대기 상태로 감지해 사용자 확인을 받고, 오프라인 상태는 복잡도를 낮춘 실속형 UX로 대응합니다.

## 1. 안전한 배포 업데이트 (`waiting` · 플로팅 배너)

새 서비스 워커를 설치할 때 자동 즉시 새로고침(`skipWaiting()` 무조건 호출 후 강제 리로드)을 사용하지 않습니다.

1. 서비스 워커 등록 후 `registration.waiting` 존재 여부와 `updatefound` → `installing.state === "installed"` 전환을 감지합니다.
2. 기존 컨트롤러(`navigator.serviceWorker.controller`)가 있는 상태에서만 "새 버전이 준비되었습니다" 플로팅 업데이트 배너를 띄웁니다. 최초 설치 시에는 배너를 띄우지 않습니다.
3. 사용자가 `[업데이트]` 버튼을 누르면 대기 중인 워커에 `{ type: "SKIP_WAITING" }` 메시지를 보냅니다.
4. `controllerchange` 이벤트가 발생하면 중복 방지 가드를 거쳐 `window.location.reload()`를 1회 실행합니다.

- 입력 중 방해를 줄이기 위해 업데이트 배너는 화면 하단 또는 상단 모서리의 비차단(non-blocking) 플로팅 형태로 둡니다.
- 사용자가 배너를 무시하고 계속 사용하다가 앱을 완전히 닫았다가 다시 열면 새 워커가 자연스럽게 활성화됩니다.

## 2. 업데이트 감지 트리거

| 트리거 | 동작 |
| --- | --- |
| 앱 포그라운드 복귀 (`visibilitychange`) | `document.visibilityState === "visible"`일 때 `registration.update()` 호출 |
| 네트워크 복구 (`online`) | 연결 회복 직후 `registration.update()` 호출 |
| 실시간 소켓 재연결 (WebSocket · SSE) | 서버 재배포로 연결이 끊겼다가 복구될 때 짧은 지연(1~2초)과 쿨다운(예: 30초)을 두고 `registration.update()` 호출 |
| 주기 점검 | 가시 상태일 때 15분 간격으로 `registration.update()` 호출 |
| 서버 버전 불일치 감지 (선택) | API 응답 헤더 또는 메타 엔드포인트의 빌드 버전이 현재 클라이언트와 다를 때 즉시 `registration.update()` 호출 |

- `registration.update()` 호출 시 30초 내외의 짧은 쿨다운을 두어 연속 재연결·포커스 전환 시 중복 요청을 방지합니다.
- `registration.update()` 호출 실패(오프라인 또는 일시적 네트워크 오류)는 조용히 무시하고 다음 트리거에서 재시도합니다.

## 3. 실속형 오프라인 UX

네트워크 단절은 2가지 시점으로 나누어 대응합니다.

| 시점 | 사용자 경험 |
| --- | --- |
| 사용 중 잠깐 단절 | 화면 상단에 슬림 오프라인 배너를 띄워 현재 상태와 자동 재동기화를 안내하고, 전송·저장 실패를 명확히 표시. `online` 복구 시 배너를 숨기고 최신 데이터와 실시간 연결을 자동 재조회 |
| 오프라인 콜드 스타트 | 프리캐시된 앱 셸로 브라우저 기본 오류 화면을 대신하고, 깔끔한 오프라인 안내 화면과 `[다시 시도]` 버튼 제공 |

- 오프라인 상태에서의 낙관적 전송 예약(Background Sync 큐)은 중복 전송·순서 역전·권한 만료 위험이 있으므로 기본 범위에서 제외하고 명확한 재시도 UX를 택합니다.
- 초기 진입 시 스플래시 화면이 네트워크 대기 때문에 무한히 멈추지 않도록 상한 타이머를 두고 오프라인 안내 화면으로 빠져나갑니다.

## 4. 캐시와 보안 경계

| 대상 자원 | 권장 전략 | HTTP `Cache-Control` |
| --- | --- | --- |
| `sw.js` · `registerSW.js` · `index.html` · `workbox-*.js` | 네트워크 재검증 필수 (캐시 지연 방지) | `no-cache, no-store, must-revalidate` |
| 해시된 JS · CSS · HTML 앱 셸 | 프리캐시 (`precacheAndRoute`) | `public, max-age=31536000, immutable` |
| 웹폰트 (`.woff2`) | 런타임 캐시 우선 (`CacheFirst`, 장기 만료) | `public, max-age=31536000, immutable` |
| 정적·파생 이미지 (`.webp`, 아이콘) | 런타임 캐시 우선 (`CacheFirst`, 수량·기간 제한) | `public, max-age=31536000, immutable` |
| API · 인증 · 실시간 소켓 · 동적 매니페스트 | 서비스 워커 네비게이션 폴백 `denylist` 제외, 캐시 미저장 | `no-store` (동적 매니페스트는 `no-cache`) |

- CDN(예: Cloudflare 기본 TTL)이나 브라우저 캐시가 `/sw.js`·`index.html`을 덮어쓰지 않도록 서버 응답 헤더에 `no-cache, no-store, must-revalidate`를 명시합니다.
- 프리캐시(`precacheAndRoute`)에는 앱 셸과 핵심 번들만 두고 대용량 폰트·일러스트는 런타임 `CacheFirst`로 분리해, 배포 직후 모바일 환경에서 새 워커가 `waiting` 상태에 도달하는 시간을 단축합니다.
- SPA 네비게이션 폴백(`NavigationRoute`)의 `denylist`에 `/api/`, 인증·토큰 엔드포인트, 동적 `/manifest.webmanifest`, 외부 연동 경로를 반드시 포함합니다.
- 인증이 필요한 업무 데이터와 개인 메시지는 기본적으로 디스크 캐시(Cache Storage·IndexedDB)에 영구 보관하지 않습니다.
- 오프라인 읽기 캐시가 제품 요구사항으로 별도 채택된 경우, 로그아웃 시점에 캐시 스토리지와 로컬 저장소를 즉시 완전히 파기합니다.
