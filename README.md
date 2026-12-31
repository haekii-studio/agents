# haekii-studio/agents

해키 스튜디오(Haekii Studio)가 제품을 만들 때 따르는 공개 에이전트 개발 규칙 플러그인 **`build@haekiistudio`** 와 마켓플레이스 저장소입니다.  
누구나 Claude Code · Codex · Antigravity · `npx skills` 환경에서 설치해 사용할 수 있습니다.

> UI 컴포넌트·토큰·에셋·디자인 시스템 기준은 별도 공개 저장소 [haekii-studio/ui](https://github.com/haekii-studio/ui) (`@haekii-studio/ui-*`, `haekii-ui` 스킬)가 전담합니다.

## 포함된 스킬 (`build@haekiistudio`)

| 스킬 | 카테고리 | 역할 | 호출 정책 |
| --- | --- | --- | --- |
| `vibe` | 워크플로 | 최상위 제품 제작 오케스트레이터 · 전체 플레이북 (`/build:vibe`) | `conditional` |
| `lean-sdlc` | 워크플로 | Use-Case 3.0 기능 명세(`docs/specs`) · 불변 ADR(`docs/adr`) · 커밋 · GitHub Flow · RC 릴리스 | `conditional` |
| `issue-management` | 워크플로 | 플랫폼 무관 이슈 트래커 어댑터 · 트리아지 5역할 · 작업 기록 규약 | `conditional` |
| `agent-context` | 워크플로 | 얇은 `AGENTS.md` · `docs/guides/` · `.agents/skills/` · 모노레포 경계 | `conditional` |
| `frontend-engineering` | 프론트엔드 | FSD v2.1 구조 · 상태 소유권 · 라우팅 · 표준 라이브러리 기준 · 용어집 | `conditional` |
| `backend-engineering` | 백엔드 | 모듈러 모놀리스 · 경량 CQRS · API · Problem Details 오류 기준 · 용어집 | `conditional` |
| `erd-to-ddd` | 설계 | 바닥 전제 → 3~4테이블 미니 ERD 점진 빌드업 → DDD · OOP 애그리거트 경계 확정 | `conditional` |
| `visual-explainer` | 설계 | 8관점 병렬 조사 · 조용한 이슈 발굴 · 대본(스토리 노트) · 클릭 드릴다운 시각화 덱 | `conditional` |
| `media-pipeline` | 풀스택 | Active Storage 3계층 · `sharp` 지배적 색상/WebP 변형 · 캐시 인식 `SmoothImage` | `conditional` |
| `pwa-engineering` | 프론트엔드 | 설치 경험 · 스탠드얼론 셸 · 업데이트/오프라인 · 웹 푸시 · 매니페스트/공유 PWA 기준 · 용어집 | `conditional` |
| `feedback` | 유틸리티 | 지침 오류·빈틈 제보 및 프로젝트 규칙 수확 (`/build:feedback`) | `explicit` |
| `skill-hotfix` | 유틸리티 | 로컬 worktree 핫픽스 (비공개 · `metadata.internal: true`) | `explicit` |

## 설치

### Claude Code
```bash
claude plugin marketplace add haekii-studio/agents
claude plugin install build@haekiistudio
```

### Codex
```bash
codex plugin marketplace add haekii-studio/agents --ref main
codex plugin add build@haekiistudio
```

### 범용 스킬 CLI (`npx skills`)
```bash
npx skills add haekii-studio/agents
# 디자인 시스템(haekii-ui)과 함께 설치 시
npx skills add haekii-studio/ui --skill haekii-ui
```

## 관리 명령 (Node.js 22+, 외부 의존성 없음)

```bash
node scripts/market/sync-manifests.mjs          # market.json → 3종 플러그인·마켓 매니페스트 동기화
node scripts/market/lint.mjs                    # 3계층 단방향·순수성·링크·앵커·claude validate 통합 검사
node scripts/market/check-links.mjs             # 고정 커밋 GitHub 예시 링크 유효성 검사
node scripts/market/sync-local.mjs --local      # 로컬 Claude · Codex · Antigravity 즉시 반영
node scripts/audit-l1.mjs                       # L1 정적 · 고정 커밋 링크 · 품질 메타 점검
node scripts/quality-audit.mjs                  # 문서 품질 점수(1~5) 현황 및 AI 재평가 대기 목록
```

## 자동 품질 · PR 스케줄러 (GitHub Actions)

| 워크플로 | 일정 (KST) | 역할 | 필요 시크릿 |
| --- | --- | --- | --- |
| `check.yml` | Push / PR | 매니페스트 정합성 · 3계층 단방향 · 순수성 · 링크 린트 | 없음 |
| `inbox-auto-label.yml` | 이슈 생성·수정 | `[inbox:*]` 제목 태그 자동 라벨 부여 | 없음 |
| `audit-l1.yml` | 매주 월 09:30 | 정적 · 링크 · 품질 메타 점검 → `inbox:audit` 이슈 동기화 | 없음 |
| `audit-quality.yml` | 매주 토 10:00 | 변경·만료 문서 AI 품질·사실 검증 → `docs/quality-scores.json` Draft PR | `GEMINI_API_KEY` |
| `weekly-triage.yml` | 매주 일 11:00 / PR `@gemini-cli` | 신뢰된 `inbox:*` 이슈 묶음 수정·린트 → Draft PR 및 댓글 반영 | `GEMINI_API_KEY` |
| `audit-l2.yml` | 매월 1일 10:30 | 채택 스택 최신 공식 문서 대조 → `inbox:upgrade` 이슈(최대 3건, 읽기 전용) | `GEMINI_API_KEY` |

## 라이선스

[MIT](./LICENSE)
