# haekii-studio/agents

해키 스튜디오(Haekii Studio)의 공개 에이전트 플러그인(`build@haekiistudio`) · 루트 `skills/` 마켓플레이스 · 회귀 평가(`evals/`) 저장소입니다. 모든 지침과 문서는 한국어로 작성하며, UI·디자인 시스템 기준은 [rebapui](https://github.com/haekii-studio/rebapui)가 전담합니다. Claude Code는 `CLAUDE.md`(`@AGENTS.md` 한 줄)를 거쳐 이 파일을 읽습니다.

| 경로 | 역할 |
| --- | --- |
| `skills/<skill>/` | 제로-빌드 유니버설 스킬 단일 원본 (`vibe/playbooks/*`, `<skill>/references/*`, `<skill>/glossary/index.md`) |
| `evals/` | 스킬 회귀 평가(`claude plugin eval`) 케이스 |
| `scripts/market/` | 공통 마켓 엔진 (`sync-manifests.mjs`, `lint.mjs`, `check-links.mjs`, `sync-local.mjs`) |
| `market.json` · `plugin.json` | 마켓 메타(`@haekiistudio`) · 공개 플러그인(`build`) · 스킬별 호출 정책(`conditional`/`explicit`) · `internal` 설정 |
| `docs/guides/` | 이 저장소 고유의 작업 가이드 (아래 표에서 필수 확인) |

## 프로젝트 가이드 (작업 전 필수 읽기)

아래 경로·작업을 수정하기 전에 해당하는 가이드를 **반드시 먼저 읽습니다**.

| 대상 경로 · 작업 | 먼저 읽을 문서 |
| --- | --- |
| `skills/` 스킬 작성 · 3계층 단방향 · `scripts/market/` 동기화·린트 | `docs/guides/guidelines.md` |
| Diátaxis 분면 · 품질 점수(1~5) · AI 사실 검증 루브릭 | `docs/guides/diataxis.md` |

## 워크플로 (경량 SDLC)

- **작업 절차**: 이 저장소의 모든 요청은 답하거나 도구를 쓰기 전에 먼저 `build:vibe` 스킬을 불러 그 절차를 따릅니다(이미 이 대화에서 불렀으면 생략). `lean-sdlc`·`issue-management`·`agent-context` 기준도 함께 따르며, 프로젝트 규칙이 다르면 프로젝트 규칙을 우선합니다.
- **기능 명세 · 설계**: `docs/specs/<feature>/` (`spec.md`, `design.md`) — 필요 시 Use-Case 3.0 형식으로 Lazy 생성합니다.
- **결정기록(ADR)**: `docs/adr/` (`NNNN-<slug>.md`) — 되돌리기 어려운 선택이나 기각한 대안을 append-only로 남깁니다.
- **이슈 트래커**: GitHub Issues (`haekii-studio/agents`).
- **커밋 · 푸시**: 커밋은 사용자 요청 시에만 수행하며, 작업이 끝났는데 미커밋이면 명세·ADR·스킬·검증을 한 커밋으로 묶을지 1회 제안합니다. 푸시·배포·전역 설치는 별도로 요청받습니다.

## 실행과 검증 원칙

- **매니페스트 동기화**: `node scripts/market/sync-manifests.mjs`
- **전체 정적 검사**: `node scripts/market/lint.mjs` (CI는 `--skip-cli`)
- **로컬 3종 동기화**: `node scripts/market/sync-local.mjs --local`
- **공개 저장소 원칙**: 사내 비공개 온톨로지·회사 전용 주소·시크릿·로컬 절대 경로는 넣지 않습니다. 사내 전용 정보는 비공개 허브(`haekii-studio/hq`)가 관리하며, `hq`가 이 공개 저장소를 단방향으로 수집합니다.
