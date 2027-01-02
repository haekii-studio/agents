---
name: frontend-engineering
description: "프로젝트 AGENTS.md에 프론트엔드 구현 기준 사용이 명시되어 있거나 사용자가 명시적으로 호출했을 때 사용합니다. FSD v2.1 디렉토리 구조, 구성 요소와 실행 흐름, 상태·데이터 흐름, 라우팅, 렌더링, 표준 라이브러리, 코드 스타일 기준입니다."
---

# 프론트엔드 엔지니어링

프로젝트의 `AGENTS.md`에 별도 프로젝트 규칙이 있으면 그 규칙을 우선합니다. 공통 기준(`index.md`)을 먼저 읽고, 프로젝트 스택에 해당하는 구현 파일만 함께 읽습니다. 상시 제약과 화면 추가·검증 체크리스트는 `frontend-react` / `frontend-angular` 규칙을, 신규 프로젝트 초기 세팅은 `project-setup` 스킬을 따릅니다.

스택별 구현 파일: `react-tanstack.md` · `angular.md`

## 레퍼런스

- [디렉토리 구조](references/directory-structure/index.md): FSD v2.1 6개 레이어, 주소 기반 `pages` 규칙, 의존성 경계와 세그먼트 배치
- [구성 요소와 실행 흐름](references/components-and-flow/index.md): 라우트·화면·훅/서비스·API 어댑터·순수 모델 간 실행 책임과 호출 방향
- [상태 관리와 데이터 흐름](references/state-and-data-flow/index.md): URL·서버 캐시·로컬·전역 상태의 소유권 분리, 조회·변경·무효화 규칙
- [라우팅과 화면 전환](references/routing/index.md): 리소스별 주소 계약, 데이터 선로딩 전환, 진행 막대, 목록 위 모달 마스킹
- [렌더링과 초기 로딩](references/rendering/index.md): SPA·CSR 기본 원칙, 코드 분할, 초기 부트 스플래시와 이미지 로딩
- [표준 라이브러리](references/standard-libraries/index.md): 라우터·서버 캐시·폼·검증·스타일링 등 표준 도구 선정 기준
- [코드 스타일과 네이밍](references/code-style/index.md): 파일·식별자 명명, 파생 계산 우선, effect 경계, 메모이제이션과 품질 도구

## 용어집 (최하위 기준)

- [프론트엔드 용어집](glossary/index.md): 이 영역 지침에서 쓰는 핵심 용어 정의와 스택별 매핑

## 품질 점수(`myScore`)와 피드백

- frontmatter에 `myScore`(`4~5` 기본 기준, `2~3` 참고 기준, `1` 적용 보류)가 있으면 그 강도로 적용합니다.
- 지침대로 구현했는데 오류가 나거나 사용자가 결과물을 명시적으로 거절한 경우에만 턴 끝에 한 줄로 `feedback` 스킬 기록 여부를 묻습니다.
