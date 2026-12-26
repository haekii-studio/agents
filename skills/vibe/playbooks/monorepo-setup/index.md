---
title: 모노레포 프로젝트 구성
summary: 클라이언트(web · client)와 백엔드(server)를 단일 저장소로 묶고 OpenAPI 계약 기반 생성 타입, 통합 실행, CI, 에이전트 문서까지 연결하는 전역 절차입니다.
order: 1
icon: workspace
---

프론트엔드 단독 저장소나 백엔드 단독 저장소는 각 도메인 스킬의 `프로젝트 구성` 플레이북을 바로 실행합니다. 한 제품을 만들기 위해 클라이언트와 백엔드를 단일 저장소(모노레포)에 함께 둘 때 이 플레이북을 따릅니다.

- 기준 구조: [모노레포 디렉토리 구조](../../../agent-context/references/monorepo-structure/index.md)
- 백엔드 세팅: [백엔드 프로젝트 구성](../backend-setup/index.md)
- 프론트엔드 세팅: [프론트엔드 프로젝트 구성](../frontend-setup/index.md)

## 1. 저장소 루트와 공통 골격 초기화

1. [모노레포 디렉토리 구조](../../../agent-context/references/monorepo-structure/index.md)에 맞춰 루트 폴더(`web/` 또는 `client/`, `server/`, `deploy/`, `docs/`, `scripts/`)를 준비합니다. 웹 전용 제품은 `web/`, 웹과 데스크톱·모바일이 공존하는 멀티 플랫폼 제품은 `client/`를 씁니다.
2. 루트 `.gitignore`에 빌드 산출물, 의존성 폴더, 로컬 환경변수(`.env`), 로컬 데이터 디렉토리, 생성된 임시 계약 산출물 중 커밋 제외 대상을 등록합니다.
3. 루트에 환경변수 키와 설명을 담은 `.env.example`을 두고, 실제 비밀값은 버전 관리에 포함하지 않습니다.

## 2. 백엔드 배치 (`server/`)

`server/` 아래 백엔드 서버 구성은 [백엔드 프로젝트 구성](../backend-setup/index.md) 플레이북을 따라 진행합니다.

- 백엔드 소스와 빌드 설정은 저장소 루트가 아닌 `server/` 안에 고립합니다.
- 로컬 개발 포트를 고정(기본 `8080`)하고, [API 설계](../../../backend-engineering/references/api-design/index.md) 기준에 맞춰 헬스체크(`/api/v1/health`)와 OpenAPI 명세(`/api/openapi`)가 응답하도록 확인합니다.
- 서버 빌드 도구에서 실행 중인 서버 없이(또는 테스트 컨텍스트로) OpenAPI 명세 JSON(`openapi.json`)을 내보내는 태스크를 연결합니다.

## 3. 클라이언트 워크스페이스 배치 (`web/` 또는 `client/`)

클라이언트 루트(`web/` 또는 `client/`) 아래 구성은 [프론트엔드 프로젝트 구성](../frontend-setup/index.md) 플레이북을 따라 진행합니다.

- 앱은 `apps/<app-name>/`(예: `apps/web`, `apps/desktop`, `apps/mobile`)에, 공용 계약·UI 패키지는 `packages/` 아래에 배치하고 워크스페이스 설정 파일(`apps/*`, `packages/*`)로 묶습니다.
- 공통 외부 의존성(UI 런타임·디자인 시스템 등) 버전은 워크스페이스 카탈로그(`catalog:`)로 단일 고정하고, 실제 사용하는 앱의 `package.json`에서 직접 선언합니다.
- 하이브리드 데스크톱·모바일 껍데기가 웹 UI 대부분을 공유한다면 `apps/web`의 빌드 산출물(`dist`)을 소비하고 프로세스 경계 타입 계약(`packages/*-contract`)만 분리합니다. 제품 전용 공용 UI(`packages/ui`)는 독립 화면 진입점이 2개 이상 생겨 중복이 발생할 때만 승격합니다.
- 각 앱의 로컬 개발 서버 프록시(`/api` → `http://localhost:8080`)를 `server/` 포트와 맞춥니다.
- 디자인 시스템을 출발점으로 채택한다면 `haekii-ui` 스킬과 [디자인 시스템 도입과 갱신](../packages/index.md) 플레이북을 이어서 실행합니다.

## 4. API 계약 연결 (서버 원본 → 생성 클라이언트 타입)

`web/`(또는 `client/`)과 `server/`는 서로의 소스를 직접 참조하지 않고 **서버가 내보낸 OpenAPI 명세를 단일 계약 원본**으로 삼아 연결합니다.

1. **계약 추출 (`server/` → `openapi.json`)**: 서버의 OpenAPI 추출 명령으로 최신 명세를 고정 경로(예: `<client-root>/packages/api-client/openapi.json` 또는 `server/build/openapi.json`)에 출력합니다.
2. **클라이언트 타입 생성 (`<client-root>/packages/api-client/` 또는 앱의 `src/shared/api/`)**: OpenAPI 명세에서 클라이언트 요청·응답 타입 파일(예: `schema.gen.ts`)을 생성하는 스크립트(`api:gen`)를 클라이언트 루트 `package.json`에 등록합니다.
   - 클라이언트 앱이 2개 이상(웹 + 데스크톱·모바일 포함)이면 공용 워크스페이스 패키지 `<client-root>/packages/api-client/`에 생성 타입과 HTTP 래퍼를 두고 각 앱이 워크스페이스 의존성으로 가져옵니다.
   - 클라이언트 앱이 1개라면 앱 내부 `src/shared/api/schema.gen.ts`에 두어도 됩니다.
3. **수동 수정 금지와 동기화 규칙**:
   - 생성된 타입 파일은 손으로 고치지 않습니다. 계약이 바뀌면 서버 API를 수정한 뒤 `계약 추출 → 타입 재생성 → 클라이언트 타입 검사` 순서로 맞춥니다.
   - 생성 파일은 포맷터·린터 경고에서 제외하되 타입 검사 대상에는 반드시 포함해 서버 계약 변경이 클라이언트 빌드 시점에 즉시 드러나게 합니다.
4. **첫 엔드포인트 호출 연결**: 웹 앱의 첫 화면 또는 초기화 코드에서 생성된 계약 타입을 사용해 `GET /api/v1/health`를 호출해 두 영역이 실제로 통신하는지 확인합니다.

## 5. 통합 실행 스크립트와 CI 연결

1. 루트에 백엔드와 클라이언트를 함께 띄우는 `dev.sh`를 둡니다. `Ctrl+C`로 종료할 때 자식 프로세스가 모두 정리되게 `trap`을 겁니다.

```bash
#!/usr/bin/env bash
set -euo pipefail

cleanup() {
  kill 0 2>/dev/null || true
}
trap cleanup INT TERM EXIT

(cd server && ./gradlew bootRun --args='--spring.profiles.active=dev') &
(cd web && pnpm dev) &

wait
```

*(위 백엔드·클라이언트 실행 명령은 프로젝트에서 채택한 스택의 로컬 실행 명령과 클라이언트 루트 경로(`web` 또는 `client`)로 바꿉니다.)*

2. CI 워크플로는 `server/` 검증(포맷·린트·정적 분석·테스트)과 클라이언트 검증(린트·타입 검사·빌드)을 병렬 job으로 구성합니다. OpenAPI 계약을 커밋으로 관리하는 경우, 서버에서 다시 추출한 명세와 커밋된 생성 타입의 차이(`git diff --exit-code`)를 CI에서 함께 검사합니다.
3. 멀티 플랫폼(`client/`) 구성에서는 웹 검증 job과 데스크톱·모바일 네이티브 빌드 job을 분리합니다. 서버 컨테이너 빌드(`deploy/`)에서는 웹 앱만 워크스페이스 필터(`--filter`)로 빌드해 데스크톱·모바일 네이티브 바이너리 설치를 제외합니다.

## 6. 프로젝트 에이전트 문서와 스킬 연결

1. 루트에 필요한 스킬을 프로젝트 스코프로 설치합니다.
   ```bash
   npx skills add haekii-studio/agents
   npx skills add haekii-studio/ui --skill haekii-ui
   ```
2. 루트 `AGENTS.md`(얇은 라우터), `CLAUDE.md`(`@AGENTS.md` 한 줄), `docs/guides/`를 세팅하고 이 저장소의 스택과 예외 규칙을 기록합니다. 경량 SDLC를 함께 쓴다면 [경량 SDLC 온보딩](../onboarding/index.md) 절차로 `docs/specs/`와 `docs/adr/`까지 함께 연결합니다.

## 7. 동작 확인

- [ ] `server/`의 포맷·린트·정적 분석·테스트·빌드가 오류 없이 통과하는가?
- [ ] 서버 OpenAPI 명세 추출과 클라이언트 타입 생성(`api:gen`)이 오류 없이 끝나고 `web/`(또는 `client/`) 타입 검사를 통과하는가?
- [ ] `web/`(또는 `client/`)의 린트·포맷·미사용 코드 검사·타입 검사·프로덕션 빌드가 통과하는가?
- [ ] 멀티 플랫폼(`client/`) 구성 시 서버 컨테이너 빌드와 웹 CI에서 데스크톱·모바일 네이티브 의존성이 격리되어 있는가?
- [ ] `sh dev.sh`로 백엔드와 클라이언트를 함께 띄웠을 때 웹 앱에서 `/api/v1/health` 프록시 호출이 정상 응답하는가?
- [ ] 루트 `AGENTS.md`에 실제 폴더 구조, 실행 명령, 스택이 정확히 반영되어 있는가?
