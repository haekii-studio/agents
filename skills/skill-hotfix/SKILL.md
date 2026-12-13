---
disable-model-invocation: true
name: skill-hotfix
description: "사용자가 명시적으로 호출했을 때만 사용합니다. 다른 프로젝트에서 작업 중 발견한 스킬 지침 문제를 로컬 마켓 저장소(haekii-studio/agents 등)의 독립 git worktree에서 안전하게 수정·린트·동기화할 때 사용합니다."
metadata:
  internal: true
---

# 로컬 마켓 스킬 핫픽스 (`skill-hotfix`)

현재 프로젝트 작업을 유지한 채, 로컬에 클론된 마켓 저장소(`haekii-studio/agents` 등)의 스킬·플레이북을 **독립 `git worktree`**에서 안전하게 수정하고 검증합니다. 이 스킬은 `metadata.internal: true`로 설정된 개인 로컬 유틸리티이며 공개 플러그인과 `npx skills` 기본 목록에서 제외됩니다.

## 안전 원칙 (필수)

1. **`main` 작업 트리 보호**: 대상 마켓 저장소의 현재 체크아웃된 작업 트리를 직접 덮어쓰지 않습니다. 반드시 `git worktree add`로 별도 브랜치(`fix/skill-<slug>`)를 열어 수정합니다.
2. **기밀 유출 원천 차단**: 대상 레지스트리의 `visibility`가 `public`이면, 현재 프로젝트의 사내 정보·비공개 제품명·도메인 고유 로직·사내 URL·로컬 경로를 절대 옮기지 않고 범용 규칙으로 일반화합니다.
3. **승인 범위 준수**: 커밋·푸시·머지는 사용자가 요청한 범위에서만 수행합니다. 기본값은 worktree 수정 + 린트 통과 + 로컬 동기화(`--local`)까지입니다.

## 실행 절차

1. **대상 마켓 경로 조회**:
   - `~/.config/haekii-agents/sources.json`을 읽어 대상 레지스트리의 `localPath`와 `visibility`를 확인합니다.
   - 설정 파일이 없으면 사용자에게 `localPath`를 확인한 뒤 진행합니다.
2. **독립 worktree 생성**:
   - 대상 저장소에서 `origin/main`(또는 `HEAD`) 기준으로 새 브랜치 worktree를 생성합니다.
   ```bash
   git -C "<localPath>" worktree add -b "fix/skill-<slug>" "<worktreeDir>" origin/main
   ```
3. **스킬 수정 (일반화 적용)**:
   - 문제 지점(`skills/<skill>/...`)만 최소 범위로 수정합니다.
   - 가능하다면 재발 방지를 위해 `evals/`에 회귀 케이스 1건 추가를 함께 제안합니다.
4. **매니페스트 동기화 & 정적 린트 검증**:
   ```bash
   node "<worktreeDir>/scripts/market/sync-manifests.mjs"
   node "<worktreeDir>/scripts/market/lint.mjs"
   ```
   - 린트(기밀 패턴·순수성·3계층 단방향·링크·앵커·`claude plugin validate`)가 실패하면 즉시 수정하고 재검증합니다.
5. **로컬 즉시 반영 (선택)**:
   - 사용자가 현재 PC에 바로 반영하길 원하면 아래 명령으로 worktree 기준으로 즉시 반영합니다.
   ```bash
   node "<worktreeDir>/scripts/market/sync-local.mjs" --local
   ```
   - Antigravity(`build` 전체)와 Claude Code·Codex의 로컬 스킬(`internal: true`)은 worktree에서 즉시 반영됩니다. Claude Code·Codex의 공개 플러그인(`build@haekiistudio`)은 원격 `main` 기반이므로 PR 머지 후 `node scripts/market/sync-local.mjs`로 반영합니다.
6. **요약 보고 및 복귀**:
   - 수정한 파일, 브랜치/worktree 경로, 린트 결과, 다음 액션(커밋·PR 또는 worktree 정리 명령)을 짧게 알리고 원래 프로젝트 작업으로 복귀합니다.
