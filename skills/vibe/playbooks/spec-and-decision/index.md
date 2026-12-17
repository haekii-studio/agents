---
title: 명세 · 결정기록 · 커밋 루프
summary: 제품 기능 추가·변경 요청을 필터링해 docs/specs와 docs/adr을 읽고, 구현·검증 뒤 한 커밋으로 마무리하는 경량 SDLC 실행 절차입니다.
order: 2
icon: transition
---

제품 기능을 추가하거나 기존 동작을 바꿀 때 따르는 실행 절차입니다. CLI 없이 일반 파일 읽기·편집과 Git만으로 동작합니다.

- 명세 작성 기준: [기능 명세와 설계 규약](../../../lean-sdlc/references/spec-and-design/index.md)
- ADR 작성 기준: [결정기록(ADR) 규약](../../../lean-sdlc/references/adr/index.md)
- 커밋·보고 기준: [작업과 커밋 루프](../../../lean-sdlc/references/commit-loop/index.md)
- Git·PR·릴리스 기준: [Git 브랜치 · PR · RC 릴리스 전략](../../../lean-sdlc/references/git-and-release/index.md)
- 이슈 트래커 기준: [이슈 트래커 규약](../../../issue-management/references/issue-tracker/index.md), [이슈와 작업 기록](../../../issue-management/references/issue-lifecycle/index.md)

## 1. 작업 전 맥락과 기존 결정 확인

1. `git status`와 현재 브랜치를 확인해 진행 중인 변경이나 기존 staging을 보존합니다. PR 기반 협업 저장소에서 새 이슈에 착수한다면 `main`에서 `feat/<번호>-<슬러그>` 또는 `fix/<번호>-<슬러그>` 브랜치를 분기할지 확인합니다.
2. 루트 `AGENTS.md`에서 이 저장소의 명세 경로(기본 `docs/specs/`), ADR 경로(기본 `docs/adr/`), 프로젝트 가이드와 이슈 트래커 어댑터(`docs/agents/issue-tracker.md`)를 확인합니다.
3. 작업 요청에 이슈 번호·URL이나 티켓 참조가 포함되어 있다면 `docs/agents/issue-tracker.md`에 적힌 조회 규칙으로 원문과 댓글 맥락을 먼저 읽습니다.
4. 요청에 관련 이슈가 있으면 [이슈와 작업 기록](../../../issue-management/references/issue-lifecycle/index.md)에 따라 저장소의 진행·종료 정책을 확인합니다.
5. 수정할 기능의 `docs/specs/<feature>/` 문서와 관련된 `docs/adr/` 파일을 먼저 읽습니다. 파일이 아직 없다면 조용히 넘어갑니다.
6. 요청이 기존 ADR의 결정과 어긋나면 조용히 덮어쓰지 않고, 어떤 ADR과 충돌하는지와 다시 열 이유를 사용자에게 먼저 드러냅니다.

## 2. 명세 대상 필터링

요청을 [기능 명세와 설계 규약](../../../lean-sdlc/references/spec-and-design/index.md)의 필터링 표에 비추어 분류합니다.

- **제품 동작·제약 변경(명세 대상)**: 새 기능 추가, 기존 동작 변경, 외부 계약·품질 제약 변경 → 3단계로 진행합니다.
- **일반 구현 변경(명세 생략)**: 내부 리팩터링, 단순 버그 수정(명세에 맞춘 복구), 사소한 스타일 수정, 단순 작업 지시 → 3단계를 건너뛰고 바로 구현·검증(4~5단계)으로 갑니다.

## 3. 명세와 결정 방향 합의

1. 구현 방향을 좌우하는 불명확한 제품 동작만 짧게 질문하고, 되돌리기 쉬운 구현 세부는 스스로 결정해 진행합니다.
2. 새 기능이거나 기존 동작이 바뀐다면 `docs/specs/<feature>/spec.md`(필요 시 `design.md`)에 **Use-Case 3.0 형식(기본 흐름 · 대체 흐름 · 경로별 수용 조건)**으로 핵심 동작과 제약을 정리합니다.
3. 여러 대안 중 되돌리기 어려운 선택을 내렸다면 [결정기록(ADR) 규약](../../../lean-sdlc/references/adr/index.md)의 3조건을 확인해 해당할 때만 `docs/adr/NNNN-<slug>.md` 작성 대상에 올립니다.

## 4. 구현과 문서 동기화

1. 실제 코드 구현은 프로젝트에 설치된 도메인 스킬(예: `build`의 `frontend-engineering`·`backend-engineering`, 디자인 시스템 `haekii-ui` 등)과 프로젝트 `docs/guides/`를 따라 수행합니다.
2. 대화 중 빠른 시행착오가 오갈 때마다 문서를 반복 수정하지 않습니다. 구현 방향이 정리된 시점에 `docs/specs/<feature>/`를 **최종 확정된 현재 진실**로 맞추고, 필요한 ADR을 작성합니다.
3. 기존에 커밋된 ADR 파일은 수정하지 않습니다. 결정이 바뀌면 새 번호의 ADR을 추가합니다.

## 5. 검증과 완료 보고

1. 코드 변경에 맞는 린트·타입 검사·테스트·빌드를 실제로 실행합니다.
2. 문서만 수정한 경우에는 마크다운 상대 링크, 수용 조건과 코드의 일치, ADR 번호 중복 여부를 확인합니다.
3. 결과 보고에서 **문서 반영 · 실제 실행한 검증 · 미실행 항목 · 커밋 여부**를 사실대로 구분해 알립니다. 관련 이슈의 결과·종료는 저장소 정책과 이슈 관리 규약의 범위에서 실제 상태를 반영합니다. UI 변경은 [UI 변경의 검증 증거](../../../issue-management/references/issue-lifecycle/index.md#ui-변경의-검증-증거)에 따라 대표 화면 캡처와 검증 결과를 관련 이슈에 남깁니다.

## 6. 결정 단위 커밋 마무리

1. 커밋은 사용자 요청 또는 `AGENTS.md`에 명시된 커밋 정책이 있을 때만 수행합니다.
2. 작업을 마쳤는데 아직 커밋하지 않았거나 다음 작업으로 넘어가려 할 때는, 이번 결정의 **명세 · ADR · 코드 · 테스트를 한 커밋으로 묶을지** 1회 제안합니다.
3. 기존 사용자의 무관한 변경이나 staging을 섞지 않으며, 푸시·PR 생성·릴리스 태그 배포는 별도 요청이나 명시된 저장소 정책이 있을 때만 실행합니다. PR 본문에는 `Closes #<번호>`(검토 대기 시 `Refs #<번호>`)로 관련 이슈를 연결합니다.
