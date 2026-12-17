---
title: AGENTS.md · docs · 프로젝트 스킬 규약
summary: 저장소 고유 지침을 얇은 AGENTS.md 라우터, docs/guides/, .agents/skills/(npx skills 심링크)로 나누어 관리하는 배치 기준입니다.
order: 4
icon: book
---

## 기본 원칙

- **전역 워크플로 기준**은 `build` 플러그인(`vibe`, `lean-sdlc`, `agent-context`)이 소유하고, **도메인 구현 기준**은 채택한 도메인 스킬(`frontend-engineering`, `backend-engineering`, 디자인 시스템 `haekii-ui` 등)이 소유합니다.
- **저장소 고유 컨텍스트**는 각 프로젝트의 루트 `AGENTS.md`(얇은 라우터), `docs/`, 그리고 필요 시 프로젝트 로컬 스킬(`.agents/skills/`)이 소유합니다.
- 충돌 시 우선순위는 **프로젝트 컨텍스트(`AGENTS.md` · `docs/` · `.agents/skills/`) > 설치된 전역 스킬 기준 > 일반 관례**입니다.

## `AGENTS.md` 구성 규칙

`AGENTS.md`는 모든 세션의 기본 컨텍스트에 상시 올라가므로 **100줄 안팎으로 얇게** 유지합니다.

| 구획 | 담는 내용 | 담지 않는 내용 |
| --- | --- | --- |
| 개요 · 경로 표 | 프로젝트 한 줄 설명과 핵심 폴더 역할 | 긴 배경 설명, 과거 결정 일기·히스토리 |
| 필수 읽기 라우팅 표 | 경로·작업별 `docs/guides/*.md` 매핑 | 가이드 본문 전문, `.agents/skills/` 스킬 목록 중복 나열 |
| 워크플로 (경량 SDLC) | `docs/specs/` · `docs/adr/` 경로와 커밋·푸시 정책 | 명세·ADR 형식 전문 |
| 구현 기준 · 프로젝트 규칙 | 채택한 스킬, 사용 스택 목록, 공통 기준 예외 사유 | 전역 스킬 지침 복사 |

### 필수 읽기 라우팅 표 작성 규칙

경로를 만질 때 무조건 읽어야 하는 정적 규칙은 단순 참고 목록 대신 **경로 또는 작업 조건 + 필수 읽기 지시** 형태로 작성합니다.

```markdown
## 프로젝트 가이드 (작업 전 필수 읽기)

아래 경로·작업을 수정하기 전에 해당하는 가이드를 반드시 먼저 읽습니다.

| 대상 경로 · 작업 | 먼저 읽을 문서 |
| --- | --- |
| `web/apps/blog/` 화면·메뉴·빌드·배포 | `docs/guides/blog.md` |
| `scripts/` 공통 자동화 작성·수정 | `docs/guides/automation.md` |
```

## 배치 기준: `docs/` vs `.agents/skills/`

모든 규칙을 한곳에 몰지 않고, **언제·어떻게 읽혀야 하는가**에 따라 `docs/`와 `.agents/skills/`를 분리합니다.

| 성격 | 권장 위치 | 이유 |
| --- | --- | --- |
| 특정 경로를 수정할 때 항상 지켜야 하는 정적 규칙·제약 | `docs/guides/` (+ `AGENTS.md` 표) | 사소한 수정에서도 누락 없이 경로 조건으로 강제 읽기 |
| 이슈 트래커 어댑터 · 트리아지 라벨 매핑 | `docs/agents/` (+ `AGENTS.md` 표) | 플랫폼별 이슈 명령과 라벨 어휘를 한곳에 모아 여러 에이전트 스킬이 공유 |
| 살아있는 기능 명세와 구현 설계 | `docs/specs/<feature>/` | 현재 제품 동작과 계약을 코드와 같은 커밋에 유지 |
| 되돌리기 어려운 결정과 기각 대안 | `docs/adr/NNNN-<slug>.md` | append-only 이력으로 재제안 방지 및 PR 리뷰에 적합 |
| 프로젝트 도메인 용어 정의 | 루트 `GLOSSARY.md` | 코드·문서·이슈에서 일관된 어휘 유지 |
| 기간 한정 마일스톤 · 현황 · 체크리스트 · 일회성 대응 맥락 | 일반 `docs/` (또는 저장소 밖 작업 폴더) | 스킬로 두면 무관한 세션 프롬프트를 계속 점유하고 종료 후 좀비 스킬이 됨 |
| 의도·상황에 따라 실행하는 다단계 절차 · 검토 · 스크립트 번들 | `.agents/skills/<name>/` | `SKILL.md` + `references/` + `scripts/`를 한 단위로 묶어 Progressive Disclosure로 필요할 때만 로드 |

## 프로젝트 로컬 스킬 운영 (`.agents/skills/` · `npx skills`)

프로젝트 전용 절차·검토·자동화 워크플로가 반복된다면 프로젝트 로컬 스킬을 둡니다.

1. **단일 원본은 `.agents/skills/<name>/`**:
   - Agent Skills 표준(`SKILL.md` + 선택적 `references/`, `scripts/`, `assets/`)을 따르며 `.agents/skills/`만 Git으로 추적합니다.
   - `npx skills` 생태계와 주요 에이전트(Claude Code, Codex, Antigravity, Cursor 등)가 공유하는 표준 경로를 기준으로 삼습니다.
2. **도구별 심링크·사본은 `.gitignore` 처리**:
   - 특정 에이전트가 별도 경로(예: `.claude/skills/`, `.cursor/skills/`)를 요구하면 원본을 복제해 커밋하지 않고 `npx skills` 방식의 심링크(또는 생성 사본)로 연결한 뒤 해당 도구 경로를 `.gitignore`에 등록합니다.
   - 사본을 직접 수정하지 않고 항상 `.agents/skills/` 원본만 편집합니다.
3. **`AGENTS.md`에 스킬 목록을 중복 기재하지 않음**:
   - 에이전트 런타임이 세션 시작 시 `.agents/skills/*/SKILL.md`의 `name`과 `description`을 시스템 프롬프트에 자동 로드합니다.
   - 스킬을 `AGENTS.md` 라우팅 표에 또 적으면 토큰이 이중 소비되고 이름·설명 변경 시 드리프트가 생깁니다. 대신 `SKILL.md`의 `description`에 실제 트리거 상황과 요청 표현을 명확히 적어 자동 발동 품질을 높입니다.
   - 단, 의도와 무관하게 특정 경로를 건드릴 때 반드시 지켜야 하는 규칙이라면 스킬이 아니라 `docs/guides/` + `AGENTS.md` 표에 둡니다.

## 에이전트 진입 파일

- 루트 `AGENTS.md`를 단일 원본으로 둡니다.
- Claude Code 호환을 위해 루트 `CLAUDE.md`에는 `@AGENTS.md` 한 줄만 둡니다.
- 프로젝트 로컬 스킬 없이 `docs/` 가이드만 쓰는 저장소에서는 도구별 스킬 심링크나 동기화 스크립트를 두지 않습니다.
