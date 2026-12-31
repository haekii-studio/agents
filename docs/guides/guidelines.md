# 스킬 작성과 마켓 엔진 (`skills/`, `scripts/market/`)

## 단일 원본 (`skills/<skill>/`)과 3계층 단방향 구조

모든 스킬의 유일한 원본은 루트 `skills/<skill>/SKILL.md`이며, 저장소 루트 자체가 공개 플러그인(`build@haekiistudio`)과 `@haekiistudio` 마켓플레이스로 동작합니다.

```text
최상위: skills/vibe/playbooks/*              ← 모든 작업 절차·조합 (references · glossary 참조 가능)
   ▼
중간:   skills/<skill>/references/*          ← 도메인 규칙·구조·스펙 (playbooks 역참조 금지)
   ▼
최하위: skills/<skill>/glossary/index.md     ← 도메인 용어 계약 (어떠한 로컬 링크도 금지)
```

| 스킬 | 카테고리 | 구성 | 호출 정책 | 공개 여부 |
| --- | --- | --- | --- | --- |
| `vibe` | 워크플로 | `SKILL.md` + `playbooks/*` | `conditional` | 공개 |
| `lean-sdlc` | 워크플로 | `SKILL.md` + `references/*` | `conditional` | 공개 |
| `issue-management` | 워크플로 | `SKILL.md` + `references/*` | `conditional` | 공개 |
| `agent-context` | 워크플로 | `SKILL.md` + `references/*` | `conditional` | 공개 |
| `frontend-engineering` | 프론트엔드 | `SKILL.md` + `references/*` + `glossary/` | `conditional` | 공개 |
| `backend-engineering` | 백엔드 | `SKILL.md` + `references/*` + `glossary/` | `conditional` | 공개 |
| `pwa-engineering` | 프론트엔드 | `SKILL.md` + `references/*` + `glossary/` | `conditional` | 공개 |
| `feedback` | 유틸리티 | `SKILL.md` + `agents/openai.yaml` | `explicit` | 공개 |
| `skill-hotfix` | 유틸리티 | `SKILL.md` + `agents/openai.yaml` | `explicit` | 비공개 (`metadata.internal: true`) |

> 디자인 시스템 · 컴포넌트 · UI/UX 기준은 이 저장소에 중복해 두지 않고 [haekii-studio/ui](https://github.com/haekii-studio/ui)의 `haekii-ui` 스킬이 단일 원천으로 관리합니다.

## 작성 규칙

- **유니버설 매니페스트**: `market.json`을 단일 원본으로 삼아 `node scripts/market/sync-manifests.mjs`가 루트 `plugin.json`(Antigravity), `.claude-plugin/plugin.json`(공개 스킬 명시 배열), `.codex-plugin/plugin.json`, 루트 마켓플레이스 파일, 명시 호출 스킬의 `agents/openai.yaml`을 자동 생성합니다.
- **스킬 단위 호출 정책 (`market.json`)**:
  - `conditional`: 런타임 하드 잠금을 두지 않고 `SKILL.md` `description`에 `AGENTS.md` 조건부 자동 트리거와 명시 호출 안내를 함께 적습니다.
  - `explicit`: `disable-model-invocation: true`, Antigravity 명시 호출 안내, `agents/openai.yaml` 3중 잠금을 유지합니다.
- **비공개 로컬 스킬 차단**: `skill-hotfix`처럼 로컬 개발 환경에서만 쓰는 유틸리티도 `skills/`에 함께 두되, ① `SKILL.md` frontmatter `metadata: { internal: true }` (`npx skills` 공식 숨김), ② `.claude-plugin/plugin.json` `skills` 배열 제외, ③ `explicit` 3중 잠금으로 외부 노출을 차단합니다.
- **순수 마크다운 · 3계층 단방향 원칙**: `playbooks/`는 `vibe`에만 두고, `references/`는 `playbooks/`를 역참조하지 않으며, 최하위 `glossary/`는 어떠한 로컬 링크도 갖지 않습니다.
- **기밀 금지**: 특정 회사·사내 업무 데이터·비공개 주소·로컬 절대 경로는 넣지 않습니다. 공개 오픈소스 예시는 40자리 고정 커밋 주소를 사용합니다.

## 동기화 · 린트 · Eval

| 작업 | 명령 |
| --- | --- |
| 매니페스트·루트 마켓플레이스 동기화 | `node scripts/market/sync-manifests.mjs` |
| 정적 린트 · 3계층 단방향 · 순수성 · 링크 · `claude plugin validate` | `node scripts/market/lint.mjs` |
| 고정 커밋 GitHub 링크 온라인 검사 | `node scripts/market/check-links.mjs` |
| 로컬 3종 에이전트 동기화 (`sources.json` 지원) | `node scripts/market/sync-local.mjs` (`--local`로 로컬 트리 즉시 반영) |
| With/Without Ablation Eval | `claude plugin eval .` |
