---
name: vibe
description: "프로젝트 AGENTS.md에 build(또는 vibe) 기준 사용이 명시되어 있거나 사용자가 명시적으로 호출했을 때 사용합니다. 모든 작업 절차(playbooks)를 총괄하고 경량 SDLC·이슈 관리·에이전트 문서·도메인 기준 스킬(UI/디자인은 haekii-ui 연동)을 조합해 실행하는 최상위 제품 제작 오케스트레이터입니다."
---

# 바이브 모드 (제품 제작 오케스트레이터)

모든 작업 절차(`playbooks/*`)의 유일한 앞문(Front Door)입니다. 저장소 `AGENTS.md`와 `docs/` 맥락을 먼저 읽고, 요청에 맞는 플레이북을 선택해 필요한 기준 스킬(`references/*`)과 용어집(`glossary/`), 그리고 UI/디자인 기준(`haekii-ui`)을 조합해 실행합니다.

## 0단계: 저장소 맥락 확인과 온보딩 분기

1. 저장소 루트의 `AGENTS.md`(없으면 `CLAUDE.md`)를 먼저 읽고, 현재 작업 경로·유형에 해당하는 `docs/guides/` 문서를 로드합니다.
2. 프로젝트 규칙(`AGENTS.md` · `docs/`)이 플러그인 공통 기준과 다르면 **프로젝트 규칙을 우선**합니다.
3. `AGENTS.md`에 `docs/specs/` · `docs/adr/` 등 워크플로 설정이 아직 없고 사용자가 프로젝트 세팅이나 도입을 원하면 [경량 SDLC 온보딩](playbooks/onboarding/index.md)으로 사용자와 상호작용해 설정합니다. 이슈 트래커·라벨만 설정하는 요청은 이슈 관리 플레이북으로 진행하며 전체 온보딩을 강제하지 않습니다. 다른 단발성 작업에서도 온보딩은 필요할 때만 제안합니다.

## 1단계: 요청 분류 — 플레이북 (How-to)

작업 유형에 맞는 플레이북을 골라 순서대로 실행합니다.

### 워크플로 · 프로젝트 문서

| 요청 유형 | 플레이북 |
| --- | --- |
| 저장소에 `docs/specs` · `docs/adr` · 이슈 트래커 · 커밋 정책과 도메인 기준을 처음 연결 | [경량 SDLC 온보딩](playbooks/onboarding/index.md) |
| 제품 기능 추가·변경 시 명세(Use-Case 3.0)·ADR 확인/갱신 및 결정 단위 커밋 루프 | [명세 · 결정기록 · 커밋 루프](playbooks/spec-and-decision/index.md) |
| 저장소 고유 가이드·로컬 스킬을 얇은 `AGENTS.md`·`docs/`·`.agents/skills/`로 구성 | [에이전트 컨텍스트 구성](playbooks/agent-context/index.md) |
| 이슈 트래커·라벨 설정, 이슈 작성·분할·트리아지·착수·종료 | [이슈 관리와 트리아지](playbooks/issue-management/index.md) |
| GitHub Flow 기반 `vX.Y.Z-rc.N` 출시 후보 검증 및 정식 `vX.Y.Z` 태그 릴리스 | [RC 검증 및 태그 릴리스](playbooks/release/index.md) |

### 풀스택 · 모노레포

| 요청 유형 | 플레이북 |
| --- | --- |
| 단일 저장소에 클라이언트(`web/` 또는 `client/`)와 백엔드(`server/`)를 묶고 OpenAPI 계약·통합 실행·CI 연결 | [모노레포 프로젝트 구성](playbooks/monorepo-setup/index.md) |
| 백엔드 API부터 프론트엔드 상태·라우팅, 화면 UI/UX까지 한 제품 기능을 일관되게 구현 | [풀스택 기능 추가](playbooks/fullstack-feature/index.md) |

### 프론트엔드 · UI(haekii-ui) · 백엔드

| 요청 유형 | 플레이북 |
| --- | --- |
| 새 프론트엔드 프로젝트를 표준 구조와 검증 도구까지 갖춰 세팅 | [프론트엔드 프로젝트 구성](playbooks/frontend-setup/index.md) |
| 새 라우트 페이지·레이아웃·슬라이스와 상태 흐름 추가 | [화면·슬라이스 추가](playbooks/new-page-and-slice/index.md) |
| `@haekii-studio/ui-*` 디자인 시스템 설치·테마 연결·갱신 | [디자인 시스템 도입과 갱신](playbooks/packages/index.md) |
| 새 화면·리소스 목록/상세/생성·레이아웃 UI 설계 및 구현 (`haekii-ui` 연동) | [새 화면·리소스 UI 설계](playbooks/new-screen-ui/index.md) |
| 기존 화면의 시각 위계·문구·반응형·다크모드·접근성 점검 및 다듬기 | [화면 다듬기와 검증](playbooks/ui-review/index.md) |
| 새 백엔드 서버를 표준 구조와 검증 도구까지 갖춰 세팅 | [백엔드 프로젝트 구성](playbooks/backend-setup/index.md) |
| 새 백엔드 기능이나 API 엔드포인트를 컨텍스트·쓰기/읽기·계약·검증까지 구현 | [새 기능·API 추가](playbooks/new-feature-and-api/index.md) |

## 2단계: 기준 스킬 (References · Glossary)

플레이북이 필요하지 않은 단일 규칙 확인이나 구현 기준 조회는 아래 스킬의 `SKILL.md`에서 필요한 `references/*`와 최하위 `glossary/`만 직접 읽습니다.

| 기준 스킬 | 맡는 영역 |
| --- | --- |
| [lean-sdlc](../lean-sdlc/SKILL.md) | Use-Case 3.0 기능 명세(`docs/specs/`), 결정기록(`docs/adr/`), 커밋 루프, GitHub Flow · RC/태그 릴리스 전략 |
| [issue-management](../issue-management/SKILL.md) | 플랫폼 무관 이슈 트래커 어댑터, 트리아지 5역할 매핑, 이슈 작성·분할·진행·종료 |
| [agent-context](../agent-context/SKILL.md) | 얇은 `AGENTS.md` 라우터, `docs/guides/` vs `.agents/skills/` 분리, `npx skills` 심링크, 모노레포 루트 구조 |
| [frontend-engineering](../frontend-engineering/SKILL.md) | FSD v2.1 구조·실행 흐름·상태·라우팅·렌더링·표준 라이브러리·코드 스타일과 프론트엔드 용어집 |
| [backend-engineering](../backend-engineering/SKILL.md) | 컨텍스트 모듈 구조·실행 흐름·API·에러·경량 CQRS 데이터 접근·코드 스타일과 백엔드 용어집 |
| [pwa-engineering](../pwa-engineering/SKILL.md) | 설치 경험·스탠드얼론 셸·업데이트/오프라인·웹 푸시·매니페스트/공유 PWA 기준과 용어집 |
| `haekii-ui` ([haekii-studio/ui](https://github.com/haekii-studio/ui)) | 디자인 시스템 토큰·컴포넌트(`@haekii-studio/ui-*`)·에셋(`/assets/*`)·적응형 UI/UX 기준 *(별도 제품 스킬로 연동)* |

## 품질 점수(`myScore`)에 따른 적용 강도

문서 상단 frontmatter에 작성자 품질 점수(`myScore`, `1~5`)가 적혀 있으면 아래 강도로 적용합니다(생략 시 기본 권장 기준).

| `myScore` | 적용 강도 |
| --- | --- |
| `4~5` | 기본 기준 — 프로젝트 규칙에 예외가 없으면 그대로 따름 |
| `2~3` | 참고 기준 — 적용을 검토하되 현재 작업 맥락에 맞게 유연하게 판단·확인 |
| `1` | 적용 보류 — 방향을 재검토 중인 기준이므로 참고만 하되 그대로 따르지 않음 |

## 지침 피드백 (마찰 시에만)

정상 작업 중에는 언급하지 않습니다. 지침대로 구현했는데 빌드·런타임 오류가 나거나, 사용자가 지침·설계 결과물을 명시적으로 거절한 경우에만 해당 턴 끝에 한 줄로 `/build:feedback` 기록 여부를 묻습니다.
