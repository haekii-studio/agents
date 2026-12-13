---
title: 에이전트 컨텍스트 구성
summary: 저장소 고유 규칙을 얇은 AGENTS.md 라우터, docs/guides/, 프로젝트 로컬 스킬(.agents/skills/ · npx skills 심링크)로 구조화하는 절차입니다.
order: 3
icon: book
---

프로젝트마다 공통 기준 스킬(`kit` 등) 외에 그 저장소에만 해당하는 빌드·배포·도메인 규칙과 전용 워크플로가 필요합니다. 정적 경로 규칙은 `docs/guides/` + `AGENTS.md`로, 반복 절차·도구 번들은 `.agents/skills/`로 나누어 구성하는 절차입니다.

- 상세 규약: [AGENTS.md · docs · 프로젝트 스킬 규약](../../../agent-context/references/agents-md-and-docs/index.md)
- 대화형 초기 연결: [경량 SDLC 온보딩](../onboarding/index.md)

## 1. 정적 가이드 분리 (`docs/guides/`)

특정 경로·파일을 수정할 때 항상 지켜야 하는 저장소 고유의 정적 규칙(예: 빌드·배포 제약, 문서 작성 규칙, 레거시 번호 매핑)을 `docs/guides/<주제>.md` 파일로 작성합니다.

1. 파일 하나에 한 가지 영역만 담습니다.
2. 사람과 에이전트가 함께 읽는 문서이므로 숨김 폴더 대신 일반 `docs/` 아래에 둡니다.
3. 기능 명세·설계는 `docs/specs/`, 되돌리기 어려운 결정은 `docs/adr/`, 프로젝트 도메인 용어는 루트 `GLOSSARY.md`에 둡니다(모두 필요할 때 lazy 생성).
4. 기간 한정 마일스톤·현황·체크리스트처럼 일회성 맥락은 스킬로 만들지 않고 일반 `docs/`(또는 저장소 밖 작업 폴더)에 둡니다.

## 2. 프로젝트 로컬 스킬 배치 (`.agents/skills/`, 필요 시)

의도·상황에 따라 실행하는 프로젝트 전용 다단계 절차, 검토 루틴, 스크립트 번들이 있다면 `.agents/skills/<name>/SKILL.md`에 둡니다.

1. `.agents/skills/`만 단일 원본으로 Git에 커밋합니다.
2. `SKILL.md`의 `description`에 실제 트리거 상황과 요청 문구를 명확히 적습니다.
3. 스킬 목록을 `AGENTS.md`에 중복 기재하지 않고 `description` 기반 Progressive Disclosure에 맡깁니다.
4. 도구별 심링크·사본 경로(`.claude/skills/`, `.cursor/skills/` 등)는 `npx skills` 방식의 심링크로 연결하고 `.gitignore`에 제외합니다.

## 3. 루트 `AGENTS.md`를 얇은 라우터로 작성

루트 `AGENTS.md`에는 과거 히스토리나 규칙 본문을 길게 쓰지 않고, 매 세션 부담 없이 읽을 수 있는 최소 맥락과 라우팅 표만 둡니다.

1. 프로젝트 한 줄 소개와 핵심 폴더 역할 표
2. **작업 전 필수 읽기 표**: 어느 경로·작업을 다룰 때 어떤 `docs/guides/*.md` 문서를 반드시 먼저 읽어야 하는지 명시 (`.agents/skills/` 스킬은 중복 나열하지 않음)
3. **워크플로 (경량 SDLC)**: `docs/specs/`, `docs/adr/` 경로와 커밋·푸시 승인 범위
4. **구현 기준과 프로젝트 규칙**: 사용하는 도메인 기준, 스택 목록, 공통 기준 예외 사유

## 4. 에이전트별 진입 파일 연결

1. 루트 `CLAUDE.md`에 `@AGENTS.md` 한 줄만 두어 Claude Code가 같은 진입 파일을 읽게 합니다.
2. Codex, Antigravity 등은 루트 `AGENTS.md`를 바로 읽습니다.

## 5. 확인

- [ ] `AGENTS.md`가 100줄 안팎의 얇은 라우터로 유지되며 과거 결정 히스토리가 쌓여 있지 않은가?
- [ ] `AGENTS.md`의 라우팅 표에 적힌 모든 `docs/guides/` 경로가 실제 파일로 존재하는가?
- [ ] `.agents/skills/` 로컬 스킬을 두었다면 `description`이 명확하고 `AGENTS.md`에 중복 나열되지 않았는가?
- [ ] 도구별 스킬 심링크·사본 폴더가 `.gitignore`에 등록되어 있는가?
- [ ] 기간 한정 마일스톤·현황 문서가 스킬이 아닌 일반 `docs/`에 있는가?
- [ ] `CLAUDE.md`가 `@AGENTS.md`를 가리키는가?
