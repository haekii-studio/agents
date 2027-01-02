# 규칙·스킬 작성 기준 (`rules/`, `skills/`, `scripts/`)

## 플랫 `rules/` + 온디맨드 `skills/` 단방향 구조

플러그인 래퍼 없이 모든 도구가 공통으로 소비하는 순수 마크다운 2축 구조를 유지합니다.

```text
최상위: rules/*.md                           ← 플랫 1층 · 상시 제약 + 일상 체크리스트 (스킬 이름으로만 참조)
   ▼
중간:   skills/<skill>/references/*          ← 온디맨드 심화 레퍼런스 · 다단계 절차 (rules/ 역참조 금지)
   ▼
최하위: skills/<skill>/glossary/index.md     ← 도메인 용어 계약 (어떠한 로컬 링크도 금지)
```

## 규칙 작성 원칙 (`rules/*.md`)

- **플랫 1층**: `rules/` 아래에 하위 디렉터리를 만들지 않습니다.
- **필수 frontmatter**: `name`(파일 슬러그와 동일), `description`(언제 읽어야 하는지 1문장), `tags`(비어 있지 않은 배열).
- **분량 제한**: 각 파일 **250줄 미만**으로 자기 완결형을 유지합니다.
- **스킬 이름 참조**: 본문에 `.agents/skills/...`, `skills/...` 같은 물리 경로를 쓰지 않고 `` `backend-engineering` 스킬 ``처럼 이름으로만 참조합니다.
- **체이닝 금지**: 다른 `rules/*.md`로 가는 로컬 링크를 두지 않습니다.

## 스킬 작성 원칙 (`skills/<skill>/`)

- **필수 frontmatter**: `name`(폴더명과 동일, 64자 이하), `description`(자동 발동 트리거 상황 명시). `SKILL.md`는 500줄 미만으로 유지합니다.
- **금지 폴더**: `playbooks/` 폴더와 단수 `reference/` 폴더를 사용하지 않습니다.
- **호출 정책**:
  - 일반(`conditional`) 스킬: `disable-model-invocation`과 `agents/openai.yaml`을 두지 않습니다.
  - 명시 호출(`explicit`) 스킬: `disable-model-invocation: true`, `description`의 명시 호출 안내, `agents/openai.yaml`(`allow_implicit_invocation: false`)을 모두 유지합니다.
- **비공개 로컬 유틸**: `skill-hotfix`처럼 로컬 전용 스킬은 frontmatter `metadata: { internal: true }`로 표시합니다.
- **공통 문서 순수성**: `backend-engineering` · `frontend-engineering` · `pwa-engineering` · `project-setup`의 공통 `index.md`에는 특정 스택 이름이나 예시 프로젝트 참조를 넣지 않고 스택별 파일(`<stack>.md`)로 분리합니다.
- **기밀 금지**: 사내 비공개 정보, 시크릿, 로컬 절대 경로를 넣지 않습니다. 공개 오픈소스 예시는 40자리 고정 커밋 주소를 사용합니다.

> 디자인 시스템 · 컴포넌트 · UI/UX 기준은 중복해 두지 않고 [haekii-studio/ui](https://github.com/haekii-studio/ui)의 `haekii-ui` 스킬이 단일 원천으로 관리합니다.

## 검증 명령

| 작업 | 명령 |
| --- | --- |
| 통합 정적 린트 (플랫 `rules/` · 스킬 · 단방향 · 순수성 · 링크 · 앵커) | `node scripts/lint.mjs` |
| 고정 커밋 GitHub 링크 온라인 검사 | `node scripts/check-links.mjs` |
| L1 정적 · 링크 · 품질 메타 감사 | `node scripts/audit-l1.mjs` |
| 문서 품질 점수(1~5) 점검 | `node scripts/quality-audit.mjs` |
