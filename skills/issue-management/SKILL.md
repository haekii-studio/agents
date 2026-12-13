---
name: issue-management
description: "프로젝트 AGENTS.md에 Build 이슈 관리 규약 사용이 명시되어 있거나 사용자가 명시적으로 호출했을 때 사용합니다. 이슈 트래커 설정, 라벨 구성, 트리아지, 이슈 작성·분할·진행·종료를 다룹니다. 저장소별 어댑터와 역할-라벨 매핑을 읽어 GitHub·Gitea·GitLab·MCP·로컬 이슈를 같은 기준으로 다룹니다."
---

# 이슈 관리

이슈는 수행할 작업과 진행 기록의 원본입니다. 제품의 현재 동작은 명세, 되돌리기 어려운 결정은 ADR에 연결합니다.

- `docs/agents/issue-tracker.md`가 실행할 명령과 대상 프로젝트를 정의합니다. 설정하지 않은 저장소에서 이슈 작업을 임의로 시작하지 않습니다.
- `docs/agents/triage-labels.md`는 트리아지 역할과 실제 라벨을 매핑합니다. 선택적으로 도입하며 기존 라벨을 무시하고 새 체계를 강제하지 않습니다.
- 읽기 요청은 읽기로 끝냅니다. 원격 이슈·라벨 변경은 사용자 요청 또는 프로젝트의 명시된 정책 범위에서 수행하고 실제 결과를 다시 조회합니다.

| 필요한 기준 | 레퍼런스 |
| --- | --- |
| 트래커 선택, 연결 검증, 플랫폼별 명령 | [이슈 트래커 규약](references/issue-tracker/index.md) |
| 기본 트리아지 5역할, 라벨 매핑과 추가 라벨 | [트리아지 라벨 규약](references/triage-labels/index.md) |
| 작성·작업 분할·진행·종료 기준 | [이슈와 작업 기록](references/issue-lifecycle/index.md) |

실행 순서는 `vibe`의 [이슈 관리 플레이북](../vibe/playbooks/issue-management/index.md)을 따릅니다. 기능 구현을 포함하는 이슈는 관련 명세·ADR을 확인한 뒤 해당 개발 플레이북으로 이어갑니다.
