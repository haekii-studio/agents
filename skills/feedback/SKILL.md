---
disable-model-invocation: true
name: feedback
description: "사용자가 명시적으로 호출했을 때만 사용합니다. 다른 프로젝트에서 haekii-studio/handbook 규칙·스킬을 쓰다 발견한 지침 오류·빈틈·더 나은 패턴을 작업 흐름을 끊지 않고 이슈로 남기거나(기본), 현재 프로젝트의 AGENTS.md·docs/rules 규칙 중 범용 승격 후보를 수확(harvest)할 때 사용합니다."
---

# 핸드북 피드백 · 규칙 수확 (`feedback`)

현재 프로젝트 작업을 멈추거나 원본 저장소로 이동하지 않고, 지침·워크플로 개선 신호만 빠르게 수집함(`haekii-studio/handbook` GitHub Issues, 디자인 시스템·컴포넌트 피드백은 `haekii-studio/ui`)으로 전달합니다.

## 기본 원칙

1. **흐름 최우선**: 원본 저장소 클론·브랜치·PR을 만들지 않습니다. 이슈 등록 또는 Prefill 링크 출력 한 번으로 신호만 남기고 즉시 원래 작업으로 돌아옵니다.
2. **기밀 제거**: 특정 회사·사내 업무 데이터·비공개 주소·접속 정보·로컬 사용자 경로는 반드시 일반화하거나 마스킹한 뒤 본문에 적습니다.
3. **제목 태그 사용 (외부 사용자 권한 호환)**: GitHub 공개 저장소는 쓰기 권한이 없는 외부 사용자가 `--label`을 직접 붙이면 실패합니다. 따라서 `--label` 옵션 대신 **제목 앞에 `[inbox:<분류>]` 태그**를 붙이면 저장소 GitHub Actions가 자동으로 라벨을 부여합니다.

## 분류 태그

| 상황 | 제목 태그 | 기본 대상 저장소 |
| --- | --- | --- |
| 지침이 틀렸거나 빌드·런타임·API와 충돌함 | `[inbox:bug]` | `haekii-studio/handbook` |
| 지침이 다루지 않는 빈틈이라 즉석에서 결정해야 함 | `[inbox:gap]` | `haekii-studio/handbook` |
| 디자인 시스템(`@haekii-studio/ui-*`) 컴포넌트·토큰·UX 개선안이 있음 | `[inbox:design]` | `haekii-studio/ui` |
| 현재 프로젝트 `AGENTS.md`·`docs/rules/` 규칙을 핸드북에 승격하고 싶음 | `[inbox:harvest]` | `haekii-studio/handbook` |
| 기존 기준보다 더 나은 패턴·네이밍·최신 방식이 보임 | `[inbox:upgrade]` | `haekii-studio/handbook` |

## 모드 1: 즉시 피드백 투척 (기본)

사용자가 작업 중 문제·불만·아이디어를 전달하면 별도 긴 인터뷰 없이 현재 대화 맥락에서 정보를 정리해 바로 등록합니다.

1. 현재 맥락에서 **관련 스킬·문서 경로**, **시도한 것 / 기대한 것 / 실제 마찰**, **일반화된 최소 재현 스니펫**, **적합한 `[inbox:*]` 태그와 대상 저장소**를 정합니다.
2. 먼저 `gh` CLI 인증 여부를 확인하고 가능하면 `--label` 없이 아래 명령으로 이슈를 생성합니다.

```bash
gh issue create -R haekii-studio/handbook \
  --title "[inbox:<bug|gap|upgrade>][<영역>] 한 줄 요약" \
  --body "$(cat <<'EOF'
## 관련 규칙 · 스킬
- 대상: `<예: frontend-react | backend-engineering>`
- 추정 경로: `<예: rules/frontend-react.md 또는 skills/frontend-engineering/references/routing/index.md>`
- 영향 범위: `<공통 규칙 | 스택 규칙 | 심화 레퍼런스 | 프로젝트 세팅 | 디자인 시스템>`

## 시도한 것 / 기대한 것 / 실제 결과
- 시도: <무엇을 하려 했는지>
- 기대: <지침대로라면 기대한 결과>
- 실제: <겪은 오류·마찰·어색한 지점>

## 일반화된 맥락 · 재현 스니펫
<사내 정보·비공개 주소·로컬 경로를 제거한 최소 코드 또는 상황 설명>

## 기대하는 반영 방향
<문서 보완 / 규칙 수정 / Eval 케이스 추가 등>
EOF
)"
```

*(디자인 시스템 `@haekii-studio/ui-*` 자체의 버그·누락 컴포넌트·토큰 이슈라면 대상 저장소를 `-R haekii-studio/ui`로 바꿉니다.)*

3. **`gh`가 없거나 인증 실패 시 폴백**:
   - 에러로 멈추지 않고, 위 제목과 본문을 URL 인코딩한 **GitHub Issue Prefill URL**(`https://github.com/haekii-studio/handbook/issues/new?title=...&body=...`)을 한 줄로 출력하고 익명화된 마크다운 초안도 함께 보여 줍니다.
4. 생성된 이슈 URL(또는 Prefill 링크)만 간결히 알리고 원래 작업으로 복귀합니다.

## 모드 2: 프로젝트 규칙 수확 (`harvest`)

사용자가 `harvest` 또는 "프로젝트 규칙 중 스킬에 올릴 만한 것 추려줘"를 요청할 때 실행합니다.

1. 현재 저장소의 `AGENTS.md`, `docs/`(가이드·ADR·컨벤션)를 읽습니다.
2. 설치된 스킬 기준과 비교해 **특정 프로젝트 전용 규칙을 제외하고**, 다른 프로젝트에서도 반복해서 유용할 **범용 후보 최대 5건**만 추립니다.
3. 후보 목록(제목 · 추천 태그 `[inbox:harvest]` · 핵심 내용 1줄)을 사용자에게 먼저 보여 주고, 사용자가 고른 항목만 모드 1과 같은 방식(`gh` 우선, 불가 시 Prefill URL)으로 등록합니다.
4. 등록된 이슈 URL(또는 Prefill 링크) 목록을 알리고 마무리합니다.
