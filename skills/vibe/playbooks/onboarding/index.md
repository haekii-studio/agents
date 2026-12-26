---
title: 경량 SDLC 온보딩
summary: 저장소를 탐색한 뒤 사용자와 대화하며 AGENTS.md에 docs/specs · docs/adr · 이슈 트래커 어댑터 · 커밋 정책과 도메인 스킬을 연결하는 대화형 초기 설정 절차입니다.
order: 1
icon: rocket
---

이 절차는 **탐색 → 발견 사항 공유 및 확인 → 초안 제시 → 승인 후 반영** 순서로 진행하는 대화형 온보딩입니다. 기본 권장 구조를 먼저 제시해 사용자가 한마디로 수락하거나 저장소 사정에 맞게 바꿀 수 있게 합니다.

- 명세 형식 기준: [기능 명세와 설계 규약](../../../lean-sdlc/references/spec-and-design/index.md)
- ADR 형식 기준: [결정기록(ADR) 규약](../../../lean-sdlc/references/adr/index.md)
- 이슈 트래커 기준: [이슈 트래커 규약](../../../issue-management/references/issue-tracker/index.md)
- 트리아지 라벨 기준: [트리아지 라벨 규약](../../../issue-management/references/triage-labels/index.md)
- Git·릴리스 기준: [Git 브랜치 · PR · RC 릴리스 전략](../../../lean-sdlc/references/git-and-release/index.md)
- 이슈 단독 설정·관리: [이슈 관리와 트리아지](../issue-management/index.md)
- 컨텍스트 배치 규약: [AGENTS.md · docs · 프로젝트 스킬 규약](../../../agent-context/references/agents-md-and-docs/index.md)

## 1. 저장소 탐색 (먼저 읽고 추측하지 않기)

질문을 던지기 전에 현재 저장소의 실제 상태를 확인합니다.

1. 루트에 `AGENTS.md`, `CLAUDE.md`가 있는지 확인하고, 이미 워크플로·명세·ADR·이슈 트래커 관련 구획이 있는지 읽습니다.
2. `docs/specs/`, `docs/adr/`, `docs/guides/`, `docs/agents/issue-tracker.md`, `docs/agents/triage-labels.md`, `GLOSSARY.md` 또는 기존 명세·설계 폴더가 있는지 확인합니다.
3. `git remote -v`와 저장소 내 이슈 스크립트(예: `scripts/gitea.mjs`), 그리고 현재 세션에서 사용 가능한 이슈 관련 MCP 도구 여부를 확인해 이슈 트래커 후보를 파악합니다.
4. 프로젝트 성격과 스택(`package.json`, `build.gradle`, `web/`·`client/`·`server/` 등)과 설치된 도메인 기준 스킬(`frontend-engineering`, `backend-engineering`, 디자인 시스템 `haekii-ui` 등)을 확인합니다.

## 2. 발견 사항 요약과 사용자 확인

탐색 결과를 3~5줄로 짧게 요약한 뒤, **이미 정해진 항목은 건너뛰고** 결정이 필요한 항목만 기본 권장안을 앞세워 확인합니다. 한 번에 장황한 설문을 던지지 않고, 기본값을 수락하면 바로 넘어갈 수 있게 묶어 묻습니다.

| 항목 | 기본 권장안 | 확인 포인트 |
| --- | --- | --- |
| 기능 명세 · 설계 경로 | `docs/specs/<feature>/` | 이미 쓰는 명세 폴더가 있으면 그대로 유지할지, 기본 경로로 옮길지 확인 |
| 결정기록(ADR) 경로 | `docs/adr/` (`0001-<slug>.md`) | 기존 ADR이 있으면 이어서 번호를 매김 |
| 이슈 트래커 어댑터 | 감지된 원격·MCP 기반 1순위 추천 (`docs/agents/issue-tracker.md`) | `GitHub(gh)` · `Gitea(스크립트/tea)` · `GitLab(glab)` · `MCP 도구` · `로컬 마크다운` · `기타(자유 입력)` · `사용 안 함` 중 선택 |
| 트리아지 라벨(선택) | 기본 다섯 역할 (`docs/agents/triage-labels.md`) | 기본 다섯 라벨 · 기존 라벨 매핑 · 사용 안 함 |
| 프로젝트 가이드 경로 | `docs/guides/` | 저장소 고유 규칙이 필요할 때 경로별 필수 읽기 표로 연결 |
| 커밋 · 푸시 정책 | 사용자 요청 시 커밋, 미커밋 상태로 작업이 끝나면 1회 제안, 푸시는 별도 요청 | 프로젝트에 자동 커밋이나 브랜치 정책이 따로 있으면 반영 |
| Git 브랜치 · 릴리스 전략 | GitHub Flow(`main` + 이슈 브랜치 + Squash PR) · `vX.Y.Z-rc.N` → `vX.Y.Z` 태그 릴리스 | 다수 협업·배포 저장소이면 `docs/guides/git-and-release.md`로 고정 |
| 도메인 구현 기준 (선택) | 감지된 스택과 설치된 `build` 도메인 스킬 · `haekii-ui` 목록 | 웹 풀스택 프로젝트가 아니면 생략 |

### 이슈 트래커 선택 시 확인 사항

1. **기본 추천 규칙**: `git remote -v`가 GitHub이면 `GitHub(gh)`, 자체 호스팅 Gitea나 전용 스크립트가 있으면 `Gitea`, GitLab이면 `GitLab(glab)`을 1순위로 제안합니다. 세션에 이슈 관리 MCP 도구가 연결되어 있다면 선택지에 함께 노출하고, 원격 저장소가 없다면 `로컬 마크다운` 또는 `사용 안 함`을 제안합니다.
2. **연결 1회 검증**: 원격 트래커(`GitHub`, `Gitea`, `GitLab`, `MCP`)를 선택했다면 파일 작성 전에 읽기 명령을 한 번 실행해(예: `gh repo view --json nameWithOwner`, `glab repo view`, 스크립트 목록 조회, MCP 프로젝트 목록 조회) 원격 주소와 인증 누락을 미리 확인합니다. 연결이 안 되면 필요한 설정만 짧게 안내하고 진행 여부를 묻습니다.
3. **트리아지 라벨(선택)**: 실제 기존 라벨을 조회한 뒤 [트리아지 라벨 규약](../../../issue-management/references/triage-labels/index.md)의 기본 다섯 역할 사용, 기존 라벨 매핑, 사용 안 함을 확인합니다. 원격 라벨 생성이 필요한 경우 대상 프로젝트와 누락 라벨을 초안에 포함합니다.

## 3. 초안 제시

파일을 고치기 전에 아래 초안을 사용자에게 그대로 보여 주고 확인받습니다.

1. `AGENTS.md`에 추가(또는 in-place 갱신)할 **워크플로 구획**과 **필수 읽기 표 추가 행** 초안
2. 이슈 트래커를 선택한 경우 [이슈 트래커 규약](../../../issue-management/references/issue-tracker/index.md)의 해당 시드로 작성한 `docs/agents/issue-tracker.md` 초안 (트리아지 라벨을 쓰면 `docs/agents/triage-labels.md` 포함)

```markdown
## 프로젝트 가이드 (작업 전 필수 읽기)

| 대상 경로 · 작업 | 먼저 읽을 문서 |
| --- | --- |
| 이슈 생성 · 조회 · 상태 변경 | `docs/agents/issue-tracker.md` |
| 이슈 트리아지(선택 시) | `docs/agents/triage-labels.md` |

## 워크플로 (경량 SDLC)

- **작업 절차**: 이 저장소의 모든 요청은 답하거나 도구를 쓰기 전에 먼저 `build:vibe` 스킬을 불러 그 절차를 따릅니다(이미 이 대화에서 불렀으면 생략). `lean-sdlc`·`issue-management`·`agent-context` 기준도 함께 따르며, 프로젝트 규칙이 다르면 프로젝트 규칙을 우선합니다.
- **기능 명세 · 설계**: `docs/specs/<feature>/` (`spec.md`, `design.md`) — Use-Case 3.0 형식(기본 흐름 · 대체 흐름 · 경로별 수용 조건)을 기본으로 쓰며, 제품 동작·제약을 수정하기 전에 관련 명세를 먼저 읽고 완료 시 현재 진실로 맞춥니다.
- **결정기록(ADR)**: `docs/adr/` (`NNNN-<slug>.md`) — 되돌리기 어려운 선택이나 기각한 대안을 append-only로 남깁니다. 작업 전 관련 ADR을 확인해 이미 기각한 안을 다시 제안하지 않습니다.
- **이슈 트래커**: `<선택한 플랫폼 요약>`. 상세 명령과 규칙은 `docs/agents/issue-tracker.md`를 따릅니다.
- **커밋 · 푸시**: 커밋은 사용자 요청 시에만 수행하며, 작업이 끝났는데 미커밋이면 명세·ADR·코드·테스트를 한 커밋으로 묶을지 1회 제안합니다. 푸시·배포는 별도로 요청받습니다.
- **Git 브랜치 · 릴리스**: `main` 중심 GitHub Flow(이슈 브랜치 → Squash PR)와 `vX.Y.Z-rc.N` → `vX.Y.Z` 태그 릴리스를 기본으로 따릅니다. 저장소 고유 배포 채널 규칙은 `docs/guides/git-and-release.md`에 둡니다.
```

*(작업 절차 줄은 "기준을 따른다"처럼 서술형으로 쓰면 설치된 스킬이 많은 환경에서 에이전트가 스스로 스킬을 부르지 않습니다. "먼저 스킬을 불러"처럼 해야 할 동작을 명령형으로 적습니다.)*

*(트리아지를 선택하지 않으면 라벨 매핑 행을 생략합니다. 이슈 트래커로 `사용 안 함`을 골랐다면 트래커와 라벨 관련 행·항목 및 issue-management 연결을 모두 생략합니다. 사용자가 경로·정책·도메인 기준을 조정했다면 확정된 값으로 맞춰 제시합니다.)*

## 4. 승인 후 파일 반영

사용자가 초안을 승인하면 아래 규칙으로 반영합니다.

1. **진입 파일 선택**:
   - 루트 `AGENTS.md`가 있으면 기존 사용자 내용을 보존하고 워크플로·필수 읽기 구획만 추가하거나 기존 구획을 in-place 갱신합니다.
   - `CLAUDE.md`만 있고 `AGENTS.md`가 없으면, 기존 `CLAUDE.md`를 그대로 쓸지 `AGENTS.md` 단일 원본 + `CLAUDE.md`(`@AGENTS.md`)로 정리할지 확인한 뒤 따릅니다.
   - 둘 다 없으면 루트 `AGENTS.md`와 `CLAUDE.md`(`@AGENTS.md` 한 줄)를 생성합니다.
2. **이슈 트래커 어댑터 작성**: 선택한 경우에만 `docs/agents/issue-tracker.md`와 트리아지를 선택했으면 `docs/agents/triage-labels.md`를 생성합니다. 원격 라벨 생성 범위까지 승인했다면 [이슈 관리와 트리아지](../issue-management/index.md)의 초기 설정 단계에 따라 누락 라벨만 생성하고 실제 목록을 재조회합니다. 토큰이나 비밀번호 원문은 적지 않습니다.
3. **Lazy 생성 원칙**: `docs/specs/`나 `docs/adr/`에 빈 폴더나 더미 파일을 미리 만들지 않습니다. 실제 첫 기능 명세나 첫 ADR이 필요할 때 폴더와 파일을 생성합니다.
4. 기존 `docs/guides/`나 프로젝트 문서가 있다면 `AGENTS.md`의 경로별 필수 읽기 표에 함께 연결합니다.

## 5. 완료 보고

- `AGENTS.md`에 반영한 경로(`docs/specs/`, `docs/adr/`, `docs/guides/`, 설정 시 `docs/agents/issue-tracker.md`, `docs/agents/triage-labels.md`)와 정책을 한눈에 보이게 요약합니다.
- 원격 라벨 생성·검증 결과와 미완료 항목을 로컬 문서 설정과 구분합니다.
- 앞으로 `vibe`, `lean-sdlc`, `issue-management` 및 같은 어댑터 경로를 읽는 스킬이 이 구획을 기준으로 동작하며, 나중에 트래커나 정책을 바꾸고 싶으면 해당 문서를 직접 편집하거나 온보딩을 다시 실행하면 된다고 안내합니다.
