---
name: agent-context
description: "저장소의 AGENTS.md, CLAUDE.md, docs/rules/, .agents/skills/ 구성과 모노레포 폴더 경계를 설계하거나 정비할 때 읽습니다."
tags: [context, agents-md, monorepo]
---

# 에이전트 컨텍스트 · 모노레포 경계 규칙

저장소 고유 지침을 3층 구조로 배치해 에이전트가 매 세션 최소한의 토큰으로 정확한 규칙만 읽게 유지합니다.

## 1. 3층 구조 (플랫 단일 계층)

| 층 | 위치 | 역할 |
| --- | --- | --- |
| 1층 (라우터) | 루트 `AGENTS.md` (`CLAUDE.md`는 `@AGENTS.md` 한 줄) | 프로젝트 개요, 경로 표, 조건별 `docs/rules/*.md` 불릿 라우터 |
| 2층 (규칙) | `docs/rules/*.md` (하위 폴더 금지) | 상시 제약과 일상 작업 체크리스트를 담은 자기 완결형 마크다운 |
| 3층 (스킬) | `.agents/skills/<name>/` (온디맨드) | 심화 레퍼런스, 다단계 절차, 스크립트 번들 |

- **충돌 우선순위**: 프로젝트 `AGENTS.md` · `docs/rules/` > 팀 공통 핸드북 규칙·스킬 > 일반 관례.
- **이중 인덱스 금지**: `rules/`는 하위 폴더 없이 플랫 1층으로 둡니다. 규칙 문서가 다른 규칙 문서를 링크로 체이닝하지 않습니다.
- **스킬은 이름으로만 참조**: 규칙 파일 본문에 `.agents/skills/...`, `skills/...` 같은 물리 경로를 하드코딩하지 않습니다. 대신 `` `backend-engineering` 스킬 ``처럼 이름으로만 가리켜 Claude · Cursor · Codex · Antigravity가 각자의 네이티브 로더로 읽게 합니다.
- **플레이북 계층 분리 금지**: 일상 실행 체크리스트는 별도 `playbooks/` 폴더로 쪼개지 않고 해당 주제의 `docs/rules/*.md` 안에 통합합니다.

## 2. 루트 `AGENTS.md` 작성 기준

`AGENTS.md`는 매 세션 상시 로드되므로 **50~100줄 이내**로 얇게 유지합니다.

- **포함할 구획**: 프로젝트 한 줄 설명, 핵심 폴더 역할 표, 불릿 리스트 형태의 규칙 라우터, 핵심 불변 원칙, 검증 명령.
- **포함하지 않을 것**: 규칙 본문 전문, 과거 결정 일기·히스토리, `.agents/skills/` 스킬 목록 중복 나열.
- **불릿 라우터 형식**: 표 대신 목록을 쓰고, 과잉 읽기를 막는 안내 문구를 1줄 둡니다.

```markdown
## 작업별 규칙 (해당하는 파일 1~2개만 읽기)

- **백엔드(`server/`) 수정·API 추가**: `docs/rules/backend-nestjs.md` — 컨텍스트 경계, CQRS, 오류 규약
- **프론트(`client/apps/web/`) 수정**: `docs/rules/frontend-react.md` — FSD 경계, 상태 소유권, UI 점검
```

## 3. `.agents/skills/` 운영 원칙

- Git으로 추적하는 단일 원본은 `.agents/skills/<name>/` 하나뿐입니다.
- 도구별 연결 폴더(`.claude/skills/`, `.cursor/skills/`, `.codex/skills/`)는 심링크(Windows는 디렉터리 정션)로 연결하고 `.gitignore`에 제외합니다.
- `AGENTS.md`에 스킬 목록을 중복 기재하지 않습니다. 스킬 자동 발동은 `SKILL.md` frontmatter의 `description`에 맡깁니다.
- 기간 한정 마일스톤, 일회성 현황판, 임시 메모는 스킬로 만들지 않고 일반 `docs/` 또는 저장소 밖 작업 폴더에 둡니다.

## 4. 모노레포 루트 경계

단일 제품 저장소에서 클라이언트와 백엔드를 함께 둘 때는 아래 경계를 지킵니다. 웹 전용은 `web/`, 웹·데스크톱·모바일 멀티 플랫폼은 `client/`를 씁니다.

```text
AGENTS.md               # 얇은 불릿 라우터
CLAUDE.md               # @AGENTS.md 한 줄
GLOSSARY.md             # 프로젝트 도메인 용어집 (선택)
.env.example            # 필수 환경변수 키와 설명
web/ 또는 client/       # 클라이언트 워크스페이스 (apps/ · packages/)
server/                 # 백엔드 서버와 마이그레이션
deploy/                 # 컨테이너 · 배포 설정
docs/
  rules/                # 플랫 개발 규칙 (AGENTS.md가 라우팅)
  specs/                # 살아있는 기능 명세 (Lazy 생성)
  adr/                  # 불변 결정기록 (Lazy 생성)
scripts/                # 저장소 공통 자동화 스크립트
```

- `web/`(또는 `client/`)과 `server/`는 소스를 직접 import하지 않고 HTTP/OpenAPI/WebSocket 계약으로만 통신합니다.
- 각 영역의 의존성·빌드 도구는 자기 폴더 안에서 독립적으로 실행되어야 합니다.
- 멀티 플랫폼 `client/`에서는 `apps/web` 산출물(`dist`)을 데스크톱·모바일이 소비하고, IPC 계약(`packages/*-contract`)만 분리합니다. 서버 컨테이너 빌드와 웹 CI에는 데스크톱·모바일 네이티브 의존성을 섞지 않습니다.

## 5. 점검 체크리스트

- [ ] `AGENTS.md`가 100줄 이하 불릿 라우터이며, "직접 해당하는 규칙 1~2개만 읽기" 지시를 포함하는가?
- [ ] `docs/rules/` 아래 하위 폴더가 없고, 규칙 간 체이닝이나 물리 스킬 경로 하드코딩이 없는가?
- [ ] `CLAUDE.md`가 `@AGENTS.md` 한 줄인가?
- [ ] 도구별 스킬 심링크 폴더가 `.gitignore`에 제외되어 있는가?
- [ ] 신규 저장소 초기 세팅이 필요하면 `project-setup` 스킬을 호출했는가?
