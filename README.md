# haekii-studio/handbook

해키 스튜디오(Haekii Studio)가 제품을 만들 때 따르는 공개 개발 규칙(`rules/`) · 에이전트 스킬(`skills/`) · 평가(`evals/`) 핸드북입니다.  
누구나 `fellow` CLI 또는 `npx skills` 환경에서 프로젝트에 가져와 사용할 수 있습니다.

> UI 컴포넌트·토큰·에셋·디자인 시스템 기준은 별도 공개 저장소 [haekii-studio/ui](https://github.com/haekii-studio/ui) (`@haekii-studio/ui-*`, `haekii-ui` 스킬)가 전담합니다.

## 3층 컨텍스트 구조

1. **루트 `AGENTS.md`** *(각 프로젝트에 배치)*: 50~100줄 이내 불릿 리스트 라우터 (`CLAUDE.md`는 `@AGENTS.md` 한 줄)
2. **`rules/*.md`** *(플랫 1층)*: 상시 제약 + 일상 작업 체크리스트 (물리 스킬 경로 없이 스킬 이름으로만 참조)
3. **`skills/*/`** *(온디맨드)*: 심화 레퍼런스, 다단계 절차, 스크립트 번들

## 포함된 규칙 (`rules/`)

| 규칙 | 태그 | 역할 |
| --- | --- | --- |
| `agent-context` | `context` | 3층 구조, 불릿 라우터 `AGENTS.md`, 모노레포 폴더 경계 |
| `spec-and-adr` | `sdlc` | Use-Case 3.0 기능 명세(`docs/specs/`), 불변 ADR(`docs/adr/`) |
| `git-and-release` | `git` | GitHub Flow, 결정 단위 커밋, `vX.Y.Z-rc.N` → 정식 태그 릴리스 |
| `fullstack-workflow` | `fullstack` | 백엔드 계약 → 프론트 연결 → UI 마감 → 통합 검증 실행 순서 |
| `fellow-cli` | `fellow` | 팀 정책·도메인 용어 조회(`fellow kb`), 드리프트 점검 및 미설치 가드레일 |
| `backend-nestjs` | `backend` | NestJS · Fastify · Drizzle 경계, CQRS, RFC 9457 오류, API 체크리스트 |
| `backend-springboot` | `backend` | Spring Boot · jOOQ · Flyway 경계, CQRS, ProblemDetail, API 체크리스트 |
| `frontend-react` | `frontend` | React · TanStack Router/Query FSD v2.1, 상태 소유권, UI 검증 체크리스트 |
| `frontend-angular` | `frontend` | Angular Standalone · Signals FSD v2.1, `computed`, UI 검증 체크리스트 |

## 포함된 스킬 (`skills/`)

| 스킬 | 분류 | 역할 | 호출 정책 |
| --- | --- | --- | --- |
| `project-setup` | 세팅 | 에이전트 문서/SDLC 온보딩, 모노레포·백엔드·프론트 초기 세팅, `@haekii-studio/ui-*` 도입 | `conditional` |
| `backend-engineering` | 심화 기준 | 모듈러 모놀리스 · 경량 CQRS · API · 오류 상세 레퍼런스 및 용어집 | `conditional` |
| `frontend-engineering` | 심화 기준 | FSD v2.1 · 상태 · 라우팅 · 렌더링 상세 레퍼런스 및 용어집 | `conditional` |
| `pwa-engineering` | 심화 기준 | 설치 경험 · 스탠드얼론 셸 · 오프라인 · 웹 푸시 · OS 연동 레퍼런스 및 용어집 | `conditional` |
| `media-pipeline` | 심화 기준 | Active Storage 3계층 · `sharp` WebP 변형 · 캐시 인식 `SmoothImage` | `conditional` |
| `erd-to-ddd` | 다단계 절차 | 3~4테이블 미니 ERD 점진 빌드업 → DDD · OOP 애그리거트 경계 확정 | `conditional` |
| `visual-explainer` | 다단계 절차 | 관점별 병렬 조사 · 의도 인터뷰 · 대본 · 한손 스케치 시각화 덱 | `conditional` |
| `issue-management` | 다단계 절차 | 플랫폼 무관 이슈 트래커 어댑터 · 트리아지 5역할 · 작업 워크플로 | `conditional` |
| `feedback` | 유틸리티 | 지침 오류·빈틈 제보 및 프로젝트 규칙 수확 | `explicit` |
| `skill-hotfix` | 유틸리티 | 로컬 worktree 핫픽스 (비공개 · `metadata.internal: true`) | `explicit` |

## 설치

```bash
# 범용 스킬 CLI (skills/ 온디맨드 스킬 설치)
npx skills add haekii-studio/handbook
npx skills add haekii-studio/ui --skill haekii-ui
```

플랫 `rules/*.md` 파일은 프로젝트의 `docs/rules/`로 가져와 루트 `AGENTS.md` 불릿 목록에 연결합니다(또는 `fellow` CLI로 동기화).

## 관리 명령 (Node.js 22+, 외부 의존성 없음)

```bash
node scripts/lint.mjs               # 플랫 rules/ · 스킬 · 단방향 · 순수성 · 링크 · 앵커 통합 검사
node scripts/check-links.mjs        # 고정 커밋 GitHub 예시 링크 유효성 검사
node scripts/audit-l1.mjs           # L1 정적 · 링크 · 품질 메타 통합 감사
node scripts/quality-audit.mjs      # 문서 품질 점수(1~5) 현황 및 AI 재평가 대기 목록
```

## 자동 품질 · PR 스케줄러 (GitHub Actions)

| 워크플로 | 일정 (KST) | 역할 | 필요 시크릿 |
| --- | --- | --- | --- |
| `check.yml` | Push / PR | 플랫 `rules/` · 스킬 · 단방향 · 순수성 · 링크 린트 | 없음 |
| `inbox-auto-label.yml` | 이슈 생성·수정 | `[inbox:*]` 제목 태그 자동 라벨 부여 | 없음 |
| `audit-l1.yml` | 매주 월 09:30 | 정적 · 링크 · 품질 메타 점검 → `inbox:audit` 이슈 동기화 | 없음 |
| `audit-quality.yml` | 매주 토 10:00 | 변경·만료 문서 AI 품질·사실 검증 → `docs/quality-scores.json` Draft PR | `GEMINI_API_KEY` |
| `weekly-triage.yml` | 매주 일 11:00 / PR `@gemini-cli` | 신뢰된 `inbox:*` 이슈 묶음 수정·린트 → Draft PR 및 댓글 반영 | `GEMINI_API_KEY` |
| `audit-l2.yml` | 매월 1일 10:30 | 채택 스택 최신 공식 문서 대조 → `inbox:upgrade` 이슈(최대 3건, 읽기 전용) | `GEMINI_API_KEY` |

## 라이선스

[MIT](./LICENSE)
