# haekii-studio/handbook

해키 스튜디오(Haekii Studio)의 공개 개발 규칙(`rules/`) · 온디맨드 에이전트 스킬(`skills/`) · 회귀 평가(`evals/`) 핸드북 저장소입니다. 모든 지침과 문서는 한국어로 작성하며, UI·디자인 시스템 기준은 [Haekii UI](https://github.com/haekii-studio/ui)가 전담합니다. Claude Code는 `CLAUDE.md`(`@AGENTS.md` 한 줄)를 거쳐 이 파일을 읽습니다.

| 경로 | 역할 |
| --- | --- |
| `rules/*.md` | 플랫 1층 개발 규칙 (상시 제약 + 일상 작업 체크리스트, 9종) |
| `skills/<skill>/` | 온디맨드 심화 레퍼런스 · 다단계 절차 · 명시 호출 유틸리티 (10종) |
| `evals/` | 규칙·스킬 회귀 평가 케이스 (4종) |
| `scripts/` | 정적 린트(`lint.mjs`) · 링크 점검(`check-links.mjs`) · 감사(`audit-l1.mjs`, `quality-audit.mjs`) |
| `docs/guides/` | 이 저장소 고유의 작성·품질 관리 기준 |

## 작업별 규칙 (해당하는 문서 1~2개만 읽기)

- **규칙·스킬 작성, 플랫 `rules/` 제약, 단방향·린트 기준**: `docs/guides/guidelines.md` — 폴더·frontmatter·참조 원칙
- **Diátaxis 분면, 품질 점수(1~5), AI 사실 검증 루브릭**: `docs/guides/diataxis.md` — 문체·중립성·하드캡 기준

## 불변 원칙

- **플랫 `rules/` 유지**: `rules/` 아래 하위 디렉터리를 만들지 않으며, 규칙 본문은 물리 스킬 경로 대신 스킬 이름으로만 참조합니다.
- **공개 저장소 청결성**: 사내 비공개 정보·회사 전용 주소·시크릿·로컬 절대 경로는 넣지 않습니다. 사내 전용 정보는 Fellow 지식베이스에서 관리합니다.
- **이슈 트래커**: GitHub Issues (`haekii-studio/handbook`).
- **커밋 · 푸시**: 커밋은 사용자 요청 시에만 수행하며, 푸시·배포는 별도로 요청받습니다.

## 검증 명령

- **통합 정적 린트**: `node scripts/lint.mjs`
- **L1 정적 감사(오프라인)**: `node scripts/audit-l1.mjs --skip-links`
- **고정 커밋 링크 점검**: `node scripts/check-links.mjs`
- **품질 점수 현황**: `node scripts/quality-audit.mjs`
