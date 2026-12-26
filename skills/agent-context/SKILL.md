---
name: agent-context
description: "프로젝트 AGENTS.md에 에이전트 컨텍스트 규약 사용이 명시되어 있거나 사용자가 명시적으로 호출했을 때 사용합니다. 얇은 AGENTS.md 라우터, docs/guides/ 정적 규칙, 프로젝트 로컬 스킬(.agents/skills/ · npx skills 심링크 패턴), 모노레포 경계를 구조화하는 기준입니다."
---

# 에이전트 컨텍스트 규약 (`agent-context`)

프로젝트마다 공통 기준 스킬 외에 그 저장소에만 해당하는 빌드·배포·도메인 규칙과 프로젝트 전용 워크플로를 어떻게 배치할지 정하는 기준입니다. 단계별 세팅 절차는 `vibe`의 `agent-context` · `monorepo-setup` 플레이북을 따릅니다.

## 레퍼런스

| 주제 | 레퍼런스 |
| --- | --- |
| 얇은 `AGENTS.md` 라우터, `docs/guides/` vs `.agents/skills/` 분리, `npx skills` 심링크 패턴 | [AGENTS.md · docs · 프로젝트 스킬 규약](references/agents-md-and-docs/index.md) |
| 클라이언트(`web/` · `client/`)와 백엔드(`server/`)를 단일 저장소로 묶을 때의 루트 폴더 경계 | [모노레포 디렉토리 구조](references/monorepo-structure/index.md) |

## 핵심 원칙

- **단일 원본 진입 파일**: 루트 `AGENTS.md`를 100줄 안팎의 얇은 라우터로 유지하고, `CLAUDE.md`에는 `@AGENTS.md` 한 줄만 둡니다.
- **정적 경로 규칙은 `docs/guides/` + `AGENTS.md` 라우팅 표**: 특정 경로·파일을 수정할 때 반드시 지켜야 하는 상시 규칙은 `docs/guides/`에 두고 `AGENTS.md`의 필수 읽기 표로 강제합니다.
- **절차·도구 번들은 `.agents/skills/`에 두고 `AGENTS.md`에 중복 기재하지 않음**: 의도·상황에 따라 호출되는 다단계 절차·검토·자동화 번들은 `.agents/skills/`를 표준 원본으로 관리하며, `SKILL.md`의 `description`을 정교하게 작성해 에이전트의 Progressive Disclosure에 맡깁니다.
- **`npx skills` 심링크 & `.gitignore` 패턴**: `.agents/skills/`만 Git으로 추적하고, 도구별 연결 폴더(`.claude/skills/`, `.cursor/skills/` 등)의 심링크·사본은 `.gitignore` 처리합니다.
- **일시적 마일스톤·현황은 스킬이 아닌 일반 문서**: 기간 한정 대응이나 일회성 체크리스트는 스킬로 만들지 않고 `docs/`(또는 저장소 밖 작업 폴더)로 관리합니다.
