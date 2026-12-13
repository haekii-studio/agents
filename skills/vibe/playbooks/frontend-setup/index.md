---
title: 프론트엔드 프로젝트 구성
summary: 새 프론트엔드 프로젝트를 FSD 레이어, 라우터, 데이터 조회 도구, 디자인 시스템, 품질 검사, 에이전트 지침까지 갖춰 세팅하는 공통 절차입니다.
order: 1
icon: rocket
---

스택별 구현: [react-tanstack.md](react-tanstack.md) · [angular.md](angular.md)

규칙 상세는 아래 레퍼런스를 따르며, 이 플레이북에서는 실행 순서만 다룹니다.

- [표준 라이브러리](../../../frontend-engineering/references/standard-libraries/index.md)
- [디렉토리 구조](../../../frontend-engineering/references/directory-structure/index.md)
- [라우팅](../../../frontend-engineering/references/routing/index.md)
- [상태 관리와 데이터 흐름](../../../frontend-engineering/references/state-and-data-flow/index.md)

## 1. 런타임 · TypeScript · 경로 별칭 초기화

1. 패키지 매니저와 Node.js 버전을 프로젝트 설정에 고정합니다.
2. TypeScript `strict` 모드를 켜고, 소스 루트를 가리키는 경로 별칭(`@/* → ./src/*`)을 등록합니다.
3. 모노레포 환경이라면 공통 의존성 버전은 워크스페이스 카탈로그로 맞춥니다.

## 2. 표준 라이브러리 등록

[표준 라이브러리](../../../frontend-engineering/references/standard-libraries/index.md) 기준에 맞춰 빌드 도구, 라우터, HTTP·서버 상태 조회 도구, 스타일링, 품질 검사 의존성을 추가합니다.

- 아직 요구사항이 없는 선택 영역 라이브러리는 미리 넣지 않습니다.

## 3. 스타일과 디자인 시스템(`@rebap-ui/*`) 연결

1. 별도 프로젝트 디자인이 없으면 [디자인 시스템 도입과 갱신](../packages/index.md) 절차와 `rebapui` 스킬에 따라 `@rebap-ui/styles`와 스택 어댑터(필요 시 `@rebap-ui/assets`)를 설치합니다.
2. 전역 스타일 진입 파일에서 `@rebap-ui/styles` CSS(필요 시 유틸리티 CSS 병행)를 불러오고, 문서 루트에 기본 테마 속성을 연결합니다.
3. 제품 전용 공용 컴포넌트는 디자인 시스템 기본 컴포넌트를 조합해 별도 폴더에 격리합니다.

## 4. 라우팅과 `pages/` 계층 연결

[디렉토리 구조](../../../frontend-engineering/references/directory-structure/index.md)와 [라우팅](../../../frontend-engineering/references/routing/index.md) 기준에 맞춰 `src/pages/`가 앱의 URL 트리와 1:1로 대응하도록 라우터를 연결합니다.

- 파일 기반 라우팅을 쓰는 스택은 `src/pages`를 라우트 루트로 지정하고 슬라이스 세그먼트(`ui`, `api`, `model`, `lib`, `config`)를 스캔에서 제외합니다.
- 설정 기반 라우팅을 쓰는 스택은 루트 라우트 파일에서 최상위 `pages/<slice>/routes.ts`를 지연 로딩으로 잇습니다.

## 5. 데이터 조회 도구 · API 프록시 · 환경 설정 연결

1. [상태 관리와 데이터 흐름](../../../frontend-engineering/references/state-and-data-flow/index.md) 기준에 맞춰 공통 HTTP 클라이언트(`src/shared/api/http.ts`)와 서버 상태 캐시 진입점을 등록합니다.
2. 로컬 개발 서버에서 백엔드 API 경로(`/api` 등)를 프록시하도록 설정해 CORS와 쿠키 문제를 줄입니다.
3. 환경마다 달라지는 값(API 주소, 공개 키 등)만 환경변수로 빼고, 키 목록을 `.env.example`에 기록합니다. 실제 `.env`와 빌드 산출물 폴더는 `.gitignore`에 추가합니다.

## 6. 기본 레이어 뼈대와 품질 검사 구성

1. `src/app/`, `src/pages/`, `src/shared/` 기본 뼈대와 빈 첫 화면을 만듭니다. (`widgets/`, `features/`, `entities/`는 해당 슬라이스가 생길 때 추가합니다.)
2. 포맷터, 린트, 미사용 코드 검사, 타입 검사, 빌드를 한 번에 돌리는 `check` 스크립트를 `package.json`에 등록합니다.
3. 자동 생성되는 라우트 트리, 빌드 산출물, 받은 디자인 시스템 폴더는 검사 대상에서 제외합니다.

## 7. 에이전트 지침(`build`)과 `AGENTS.md` 연결

프론트엔드 단독 저장소라면(모노레포는 루트에서 한 번만 구성) 프로젝트에 필요한 스킬(`build@haekiistudio` 및 `rebapui`)을 연결하고 [에이전트 컨텍스트 구성](../agent-context/index.md) 절차에 따라 `AGENTS.md`와 `CLAUDE.md`를 세팅합니다.

- 루트 `AGENTS.md`에 `build:vibe` 기준 사용과 프로젝트 스택, `rebapui` 디자인 시스템 사용, 예외 규칙을 명시합니다.

## 8. 동작 확인

- [ ] 포맷 검사, 린트, 미사용 코드 검사, 타입 검사, 프로덕션 빌드가 모두 경고·오류 없이 통과하는가?
- [ ] 로컬 개발 서버를 띄웠을 때 첫 화면 렌더링, 디자인 토큰 적용, `/api` 프록시 전달이 정상 동작하는가?
- [ ] 루트 `AGENTS.md`에 스택과 실행 명령이 정확히 기록되어 있는가?
