---
title: 이슈 트래커 규약
summary: 스킬에 특정 플랫폼 명령을 고정하지 않고 저장소별 어댑터 문서(docs/agents/issue-tracker.md)로 GitHub·Gitea·GitLab·MCP·로컬 마크다운을 유연하게 연결하는 기준입니다.
order: 1
icon: route
---

이슈를 관리하는 플랫폼은 프로젝트마다 다릅니다. 스킬과 플레이북에 특정 CLI 명령을 고정하지 않고, 저장소별 어댑터 문서 한 장에 플랫폼 명령과 규칙을 모아 두어 모든 에이전트 스킬이 같은 경로를 참조하도록 하는 기준입니다.

## 배치 위치와 연결

- **기본 경로**: `docs/agents/issue-tracker.md`
- **진입 연결**: 루트 `AGENTS.md`의 작업 전 필수 읽기 표에 `이슈 생성 · 조회 → docs/agents/issue-tracker.md` 행을 연결합니다.
- **트리아지 라벨 (선택)**: [트리아지 라벨 규약](../triage-labels/index.md)의 기본 역할 또는 기존 라벨을 `docs/agents/triage-labels.md`에 매핑하고 `AGENTS.md`에서 함께 연결합니다.
- **Lazy 생성 원칙**: 소규모·문서 전용 저장소에서 이슈 트래커를 쓰지 않는다면 빈 파일을 만들지 않습니다.
- **타 스킬 번들 호환**: `docs/agents/issue-tracker.md` 경로를 그대로 쓰면 외부 트리아지·티켓 분할 스킬을 함께 설치한 환경에서도 중복 설정 없이 같은 어댑터를 공유합니다.

## 공통 인터페이스 (플랫폼 무관 계약)

어떤 플랫폼을 쓰더라도 `docs/agents/issue-tracker.md`에는 아래 6가지 기본 동작의 실행 방법을 명시합니다.

| 동작 | 어댑터 문서에 적을 내용 |
| --- | --- |
| **생성** | 제목·본문·라벨을 넘겨 이슈를 만드는 명령 또는 도구 호출 방법 (긴 본문 전달 방식 포함) |
| **조회** | 이슈 번호·ID로 본문, 상태, 라벨, 댓글 전체를 읽는 방법 |
| **목록** | 상태(`open`/`closed`)와 라벨 조건으로 열린 이슈를 조회하는 방법 |
| **댓글** | 기존 이슈에 진행 결과나 확인 질문을 남기는 방법 |
| **라벨 · 상태 변경** | 라벨 추가·제거 및 상태 전환 방법 |
| **닫기** | 종료 사유를 남기고 이슈를 닫는 방법 |

트리아지를 사용하는 트래커에서는 실제 라벨 목록 조회와 승인된 누락 라벨 생성 방법도 기록합니다. 라벨 생성이 지원되지 않으면 가능한 매핑과 수동 설정 절차를 구분합니다.

필요한 저장소에서는 아래 항목을 추가로 기록합니다.

- **검증 증거 첨부**: 화면 변경이 있는 이슈의 결과 댓글에 실제 캡처를 첨부하는 플랫폼 기본 기능·명령, 반환 링크 또는 Markdown의 사용법, 첨부 권한과 보안 제약을 적습니다. 지원되지 않으면 미첨부 이유를 남깁니다. 외부 이미지 호스팅으로 임의 전환하지 않습니다.
- **PR을 요청 창구로 보기**: 외부 PR을 이슈와 동일한 트리아지 큐로 다룰지 여부(기본값 `no`).
- **신뢰 작성자 가드레일**: 공개 저장소에서 무인 자동화 스케줄이 이슈를 읽고 처리할 때, 소유자 또는 지정된 유지관리자가 작성한 이슈만 실행하도록 제한하는 조건.

## 플랫폼별 시드 템플릿

온보딩 시 감지된 저장소 환경에 맞는 시드를 출발점으로 삼아 `docs/agents/issue-tracker.md`를 작성합니다.

### 1. GitHub (`gh` CLI)

`git remote`가 `github.com`을 가리킬 때 기본으로 제안합니다. 온보딩 시 `gh repo view --json nameWithOwner`로 대상 저장소와 인증 상태를 확인합니다.

```markdown
# 이슈 트래커: GitHub

이 저장소의 이슈는 GitHub Issues에서 관리합니다. 모든 이슈 작업은 `gh` CLI로 수행합니다.

## 사용법

- **이슈 만들기**: `gh issue create --title "..." --body "..."` (긴 본문은 `--body-file <경로>`)
- **이슈 읽기**: `gh issue view <번호> --json number,title,body,labels,comments`
- **이슈 목록**: `gh issue list --state open --json number,title,labels` (`--state closed`, `--label` 필터도 사용)
- **댓글 달기**: `gh issue comment <번호> --body "..."`
- **라벨 변경**: `gh issue edit <번호> --add-label "..." --remove-label "..."`
- **이슈 닫기**: `gh issue comment <번호> --body "..."` 후 `gh issue close <번호>`
- **라벨 초기 설정(승인 시)**: `gh label list -R <OWNER/REPO> --limit 1000`로 기존 라벨을 확인하고, 누락 라벨만 `gh label create <이름> -R <OWNER/REPO> --color <6자리 HEX> --description "..."`로 생성합니다. 기존 라벨 덮어쓰기 옵션은 사용하지 않습니다.

포크 저장소에서는 `gh`가 상위(upstream) 저장소를 가리킬 수 있으므로, 첫 생성 전 `gh repo view --json nameWithOwner`로 대상 저장소를 확인합니다.

## PR을 요청 창구로 보기

**PR을 요청 창구로 봄: no.**
```

### 2. Gitea (저장소 경량 스크립트 또는 `tea` CLI)

자체 호스팅 Gitea 저장소일 때 제안합니다. 외부 의존성 없는 저장소 내 API 스크립트(예: `scripts/gitea.mjs`)나 `tea` CLI 중 프로젝트가 채택한 도구를 명시합니다.

```markdown
# 이슈 트래커: Gitea

이 저장소의 이슈와 PR은 자체 호스팅 Gitea(`<Gitea 저장소 URL>`)에서 관리합니다.
모든 작업은 `scripts/gitea.mjs`(또는 `tea` CLI)로 수행하며, 토큰은 `GITEA_TOKEN` 환경변수 또는 `~/.gitea-token`에서 읽습니다.

## 사용법

- **이슈 만들기**: `node scripts/gitea.mjs issue create --title "..." --body-file <경로> --label "..."`
- **이슈 읽기**: `node scripts/gitea.mjs issue view <번호>` (`--json` 지원)
- **이슈 목록**: `node scripts/gitea.mjs issue list --state open --json` (`--state closed`·`--label` 지원 여부는 실제 스크립트 확인)
- **댓글 달기**: `node scripts/gitea.mjs issue comment <번호> --body "..."`
- **라벨 · 닫기**: `node scripts/gitea.mjs issue edit <번호> --add-label "..." --close --comment "..."`
- **라벨 초기 설정(승인 시)**: 실제 스크립트 또는 `tea`의 라벨 명령 지원을 먼저 확인합니다. 미지원이면 선택한 저장소의 Gitea API 또는 UI에서 조회·생성하며 그룹·다른 프로젝트를 변경하지 않습니다.

## 신뢰 작성자 가드레일 (선택)

공개 저장소에서 무인 자동화를 돌릴 때는 소유자 계정(`<소유자 ID>`)이 작성한 지정 라벨 이슈만 처리합니다.

## PR을 요청 창구로 보기

**PR을 요청 창구로 봄: no.**
```

### 3. GitLab (`glab` CLI)

`git remote`가 GitLab 호스트를 가리킬 때 제안합니다. 온보딩 시 `glab repo view -R <GitLab 프로젝트 URL>`로 연결을 확인합니다.

```markdown
# 이슈 트래커: GitLab

이 저장소의 이슈는 GitLab Issues에서 관리합니다. 모든 명령에서 `-R <GitLab 프로젝트 URL>`로 대상 프로젝트를 지정합니다.

## 사용법

- **이슈 만들기**: `glab issue create -R <GitLab 프로젝트 URL> --title "..." --description "..." --label "..."` (긴 본문은 파일을 읽어 `--description` 값으로 전달)
- **이슈 읽기**: `glab issue view <번호> -R <GitLab 프로젝트 URL> --comments`
- **이슈 목록**: `glab issue list -R <GitLab 프로젝트 URL>` (기본은 열린 이슈, 닫힌 이슈는 `--closed`, 라벨 필터는 `--label`)
- **댓글 달기**: `glab issue note <번호> -R <GitLab 프로젝트 URL> --message "..."`
- **라벨 변경**: `glab issue update <번호> -R <GitLab 프로젝트 URL> --label "..." --unlabel "..."`
- **이슈 닫기**: 종료 사유를 댓글로 남긴 뒤 `glab issue close <번호> -R <GitLab 프로젝트 URL>`
- **라벨 초기 설정(승인 시)**: `glab label list -R <GitLab 프로젝트 URL> --per-page 100`으로 실제 라벨을 모두 확인합니다(페이지가 더 있으면 `--page`, 필요 시 상위 그룹 라벨도 조회). 누락 라벨만 `glab label create -R <GitLab 프로젝트 URL> --name <이름> --color <HEX> --description "..."`로 생성하고 실제 목록을 다시 조회합니다.

## PR(MR)을 요청 창구로 보기

**MR을 요청 창구로 봄: no.**
```

### 4. MCP 도구 연동 (Linear · Jira · 협업 플랫폼 등)

현재 세션에 이슈 관리 MCP 서버가 연결되어 있을 때 제안합니다. CLI 대신 실제 MCP 서버명, 현재 제공하는 도구명, 프로젝트 식별자를 명시합니다. 아래 도구명은 예시이며 지원하지 않는 동작을 임의로 만들지 않습니다.

```markdown
# 이슈 트래커: MCP (<플랫폼명>)

이 저장소의 이슈는 `<플랫폼명>`에서 관리하며, 연결된 `<MCP 서버명>` MCP 도구로 접근합니다.
- **대상 프로젝트 / 팀**: `<프로젝트 ID 또는 키>`

## 사용법

- **이슈 만들기**: `create_issue` (프로젝트 ID, 제목, 본문, 유형·라벨 지정)
- **이슈 읽기**: `get_issue` (이슈 키 또는 ID)
- **이슈 목록**: `list_issues` (프로젝트·상태·라벨 필터)
- **댓글 달기**: `comment_issue`
- **상태 · 라벨 변경**: `update_issue`
- **이슈 닫기**: `comment_issue`로 결과를 남긴 뒤 `update_issue`로 완료 상태 전환
- **라벨 초기 설정(선택)**: 실제 라벨 조회·생성 기능이 제공되는지 확인하고 승인된 범위에서 사용합니다.
```

### 5. 로컬 마크다운 (원격 트래커 없음)

원격 이슈 트래커 없이 혼자 관리하는 저장소나 오프라인 환경에서 사용합니다. 기능 단위로 폴더를 나누고 티켓당 파일 하나를 둡니다.

```markdown
# 이슈 트래커: 로컬 마크다운

이 저장소의 이슈는 `.scratch/<feature-slug>/issues/` 아래 티켓당 1개 마크다운 파일로 관리합니다.

## 사용법

- **파일 경로**: `.scratch/<feature-slug>/issues/<NN>-<slug>.md` (`01`부터 의존성 순번 부여)
- **이슈 만들기**: 번호 순서대로 새 파일을 작성하고 상단에 `Status: open`, `Blocked by: 없음`을 기재합니다. 트리아지를 사용하면 `Triage:`에 매핑된 판정 역할을 기록합니다.
- **이슈 읽기 · 목록**: 해당 폴더의 마크다운 파일을 직접 읽어 확인
- **댓글 달기**: 파일 하단 `## Comments` 절에 날짜와 내용을 누적 기록
- **라벨 · 상태 변경 · 닫기**: `Triage:`의 역할을 변경하고, 진행 및 종료는 `Status:` 줄을 `in-progress` 또는 `closed`로 갱신
```

### 6. 기타 도구 (자유 서술)

위 다섯 분류에 속하지 않는 사내 시스템·웹훅·전용 스크립트는 사용자가 설명한 절차를 그대로 기록하되, 6가지 기본 동작(생성·조회·목록·댓글·라벨/상태·닫기)과 인증 방식이 빠지지 않게 정리합니다.

## 안전 수칙

- API 토큰, 비밀번호, 개인 액세스 키 값은 `docs/agents/issue-tracker.md`에 적지 않고 환경변수명이나 로컬 자격증명 파일 경로만 남깁니다.
- 외부 스킬이나 오픈소스 원본 저장소를 참조하는 작업에서 프로젝트 이슈를 잘못 등록하지 않도록, 첫 이슈 생성 전 대상 저장소와 프로젝트를 확인합니다.
