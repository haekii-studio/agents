---
title: 매니페스트와 OS 연동 기능
summary: 중복 창 방지 매니페스트 계약, 바로가기, 외부 공유 받기·보내기, 네이티브 파일·사진첩 연동 기준입니다.
order: 5
icon: share-2
---

웹 앱 매니페스트와 OS 연동 API를 결합해 앱 아이콘 길게 누르기 바로가기, 중복 창 방지, 공유 받기·보내기, 네이티브 파일·사진첩 선택 동선을 연결합니다.

## 1. 웹 앱 매니페스트 계약

```json
{
  "id": "/",
  "name": "앱 이름",
  "short_name": "짧은 이름",
  "start_url": "/",
  "scope": "/",
  "display": "standalone",
  "launch_handler": {
    "client_mode": "focus-existing"
  },
  "icons": [
    { "src": "/icons/icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any" },
    { "src": "/icons/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any" },
    { "src": "/icons/icon-512-maskable.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable" }
  ],
  "shortcuts": [
    { "name": "받은함", "url": "/inbox" },
    { "name": "빠른 검색", "url": "/search" }
  ],
  "related_applications": [
    { "platform": "webapp", "url": "https://example.com/manifest.webmanifest" }
  ]
}
```

- **`id` 고정**: 설치 정체성을 식별하므로 `start_url`에 쿼리가 붙거나 바뀌어도 동일한 앱으로 인식되도록 `id`를 명시합니다.
- **중복 창 방지 (`launch_handler`)**: `client_mode: "focus-existing"`을 지정해 알림·링크 재진입 시 여러 창이 열리지 않고 기존 창을 포커스합니다.
- **아이콘 분리 (`any` · `maskable`)**: `any`와 `maskable`을 별도 항목으로 선언하고, `maskable` 아이콘은 중앙 안전 영역 안에 심볼을 배치해 원형·둥근 사각형 크롭에서 잘리지 않게 합니다.
- **바로가기 (`shortcuts`)**: 자주 쓰는 진입점 2~4개를 선언해 홈 화면 아이콘 길게 누르기 메뉴에 노출합니다.
- **설치 여부 감지 (`related_applications`)**: 자기 자신의 매니페스트 절대 URL을 `platform: "webapp"`으로 선언하면, Chrome Android 등에서 `navigator.getInstalledRelatedApps()`로 브라우저 탭에서도 이미 설치된 상태를 감지해 불필요한 설치 배너와 ‘미지원’ 오표시를 막을 수 있습니다.
- **동적 브랜딩 캐시**: 서버가 워크스페이스별 매니페스트를 동적 생성할 때는 `Cache-Control: no-cache` 응답 헤더를 반환하고 서비스 워커 네비게이션 폴백에서 제외합니다.

## 2. 외부에서 공유 받기 (`share_target`)

Android 등 `share_target` 지원 환경에서 다른 앱의 공유 시트에 대상 앱을 등록해 텍스트·URL·파일을 바로 전달받습니다.

| 공유 유형 | 권장 방식 | 처리 흐름 |
| --- | --- | --- |
| 텍스트 · URL 공유 | `GET` (`/share?title=...&text=...&url=...`) | 공유 대상 선택 화면에서 쿼리를 읽어 전달 대상 지정 |
| 이미지 · 파일 공유 | `POST` (`multipart/form-data`) | 서비스 워커 `fetch` 핸들러가 데이터를 받아 임시 캐시·메모리에 저장한 뒤 `303 See Other`로 `/share` 화면으로 이동 |

- 수신한 텍스트·URL·파일은 크기와 MIME 형식을 검증하고, 외부 링크는 허용 스킴(`http:`, `https:`)만 취급합니다.
- 미인증 상태에서 `/share`로 진입하면 로그인 화면으로 리다이렉트하되 공유 맥락이 유실되지 않도록 보존 경로를 함께 설계합니다.
- 전송이 끝나거나 취소하면 임시 저장한 공유 파일을 즉시 삭제합니다.

## 3. 외부로 공유하기 (`Web Share API`)

앱 안의 링크·텍스트·이미지를 OS 기본 공유 시트로 내보냅니다.

- 호출 전 `typeof navigator.share === "function"`으로 지원 여부를 확인합니다.
- 파일 공유 시에는 반드시 `navigator.canShare?.({ files })`로 해당 파일 형식의 공유 가능 여부를 먼저 판별합니다.
- `AbortError`(사용자가 공유 시트를 직접 닫은 경우)는 오류 토스트로 표시하지 않습니다.
- 미지원 데스크톱·브라우저에서는 URL 클립보드 복사 또는 원본 파일 다운로드로 폴백합니다.

## 4. 파일 · 사진첩 · 카메라 연동

- `<input type="file" accept="image/*,video/*,application/pdf" multiple>`을 사용해 OS 네이티브 사진첩·카메라·파일 선택기를 호출합니다.
- 브라우저의 파일 선택기는 사용자가 직접 고른 항목만 앱에 전달하므로 별도 전체 접근 권한 팝업이 필요 없습니다.
- 웹 보안 모델상 앱 내부에서 사용자 기기의 전체 사진첩을 백그라운드로 스캔하거나 자체 갤러리를 구성할 수는 없습니다.
- 데스크톱과 태블릿 사용성을 위해 클립보드 이미지 붙여넣기(`paste`)와 드래그 앤 드롭 업로드를 함께 지원합니다.
- 모바일에서 `<input>` 요소가 `display: none`이면 일부 환경에서 동작이 어긋날 수 있으므로 `sr-only` 스타일이나 버튼 연결(`<label>`/`click()`)로 안전하게 호출합니다.
