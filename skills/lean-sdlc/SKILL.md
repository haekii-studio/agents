---
name: lean-sdlc
description: "프로젝트 AGENTS.md에 경량 SDLC(docs/specs · docs/adr) 사용이 명시되어 있거나 사용자가 명시적으로 호출했을 때 사용합니다. CLI 없이 Use-Case 3.0 기능 명세, 불변 ADR, 결정 단위 커밋 루프, GitHub Flow · RC/태그 릴리스 기준을 제공하는 기준 스킬입니다."
---

# 경량 SDLC (Lean SDLC)

별도 CLI나 전용 뷰어 없이 **순수 마크다운과 Git**만으로 "지금 제품이 무엇을 보장하는지(`docs/specs/`)"와 "왜 그렇게 결정했는지(`docs/adr/`)"를 코드와 함께 유지하는 규약입니다. 단계별 실행 절차(대화형 온보딩 · 명세/결정/커밋 루프)는 `vibe`의 플레이북을 따릅니다.

## 레퍼런스 (규칙과 형식)

필요한 기준만 골라 읽습니다.

| 주제 | 레퍼런스 |
| --- | --- |
| 무엇을 명세로 남길지, Use-Case 3.0 기반 `docs/specs/<feature>/` 구조와 작성 규칙 | [기능 명세와 설계 규약](references/spec-and-design/index.md) |
| 언제 ADR을 쓸지, `docs/adr/NNNN-<slug>.md` 3조건과 append-only 불변 원칙 | [결정기록(ADR) 규약](references/adr/index.md) |
| 작업 중 문서 보류, 결정 단위 1커밋, 미커밋 1회 제안과 사실 기반 완료 보고 | [작업과 커밋 루프](references/commit-loop/index.md) |
| `main` 중심 GitHub Flow(이슈 브랜치·Squash PR)와 `vX.Y.Z-rc.N` → `vX.Y.Z` 태그 릴리스 | [Git 브랜치 · PR · RC 릴리스 전략](references/git-and-release/index.md) |

이슈 트래커, 트리아지 및 작업 진행 기준은 별도 [issue-management](../issue-management/SKILL.md) 스킬이 소유합니다.

## 핵심 원칙 요약

- **점진적 도입**: 과거 프로젝트 전체를 소급 문서화하지 않고, 지금 추가하거나 수정하는 기능부터 기록합니다.
- **Lazy 생성**: `docs/specs/`와 `docs/adr/`에 빈 폴더나 더미 파일을 미리 만들지 않고, 첫 문서가 필요할 때 생성합니다.
- **현재 진실과 이유의 분리**: `docs/specs/`에는 지금 유효한 동작(Use-Case 3.0)과 설계만 남기고, 바뀐 이유와 기각한 대안은 `docs/adr/`에 append-only로 남깁니다.
- **대화형 설정**: 프로젝트 `AGENTS.md`에 경로와 정책을 추가할 때는 저장소를 먼저 탐색하고, 기본 권장안을 제시해 사용자 확인을 거친 뒤 수정합니다.
