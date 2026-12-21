---
name: ui-craft
description: "프로젝트 AGENTS.md에 ui-craft 사용이 명시되어 있거나 사용자가 명시적으로 호출했을 때 사용합니다. Haekii UI(@haekii-studio/ui-*) 부품과 외부 impeccable 스킬을 충돌 없이 조합하고 결함 환류(제품 → Haekii UI)와 완성 화면 수확 선순환을 실행합니다."
---

# 해키스튜디오 UI 제작 워크플로우 (`ui-craft`)

`@haekii-studio/ui-*` 디자인 시스템 부품 위에 검증된 레이아웃·마감 워크플로우(`impeccable`)를 얹어 완성도 높은 제품 화면을 만들고, 그 과정에서 발견한 결함과 완성 장면을 다시 `Haekii UI`로 환류하는 **선순환 작업 절차**입니다.

> 이 스킬은 `Haekii UI` 자체의 실전 `Templates` 레퍼런스가 충분히 쌓일 때까지 외부 마감 엔진(`impeccable`)을 안전하게 엮어 쓰는 **교체·제거 가능한 얇은 어댑터**입니다. 제품 소스 코드에는 이 스킬이나 `impeccable`에 대한 런타임 의존을 남기지 않습니다.

## 역할 분담

| 계층 | 담당 | 성격 |
| --- | --- | --- |
| `haekii-ui` | 토큰(`--hkui-sys-*`), 37종 컴포넌트, 라인 필드 8종 빈 상태·아바타, 아이콘 연동 | 영구 디자인 시스템 원천 |
| `impeccable` | 공간 진단, 시각 위계, 마감(`layout` · `critique` · `distill` · `polish` · `harden` · `adapt`) | 임시 외부 마감 엔진 (추후 제거 가능) |
| `ui-craft` (이 스킬) | 설치 확인, `Haekii UI` × `impeccable` 충돌 해소, 결함 환류, 완성 화면 `Templates` 승격 | 해키스튜디오 워크플로우 오케스트레이터 |

---

## 0단계: `impeccable` 설치 확인 (팀원 온보딩)

작업을 시작하기 전에 현재 에이전트 세션에 `impeccable` 스킬이 로드되어 있는지 확인합니다.

- **설치되어 있으면**: `impeccable`의 해당 서브 명령을 로드해 아래 1단계 경계 규칙 안에서 실행합니다.
- **설치되어 있지 않으면**: 작업 시작 전에 팀원에게 아래 1줄 설치 방법을 안내합니다.

```bash
# 권장: 공식 인터랙티브 설치기 (사용 중인 에이전트·전역/프로젝트 범위 선택)
npx impeccable install

# 대안: generic skills CLI
npx skills add https://github.com/pbakaus/impeccable --skill impeccable
```

- 팀원이 지금 바로 설치하기 어려운 환경(오프라인·제한된 PC 등)이라면 작업을 막지 않고 [references/spatial-rules.md](references/spatial-rules.md)의 내장 최소 공간·마감 기준만으로 즉시 진행합니다.

---

## 1단계: `Haekii UI` × `impeccable` 충돌 해소 규칙 (불변 4원칙)

`impeccable`은 범용 프론트엔드 스킬이므로 아래 4가지 경계를 반드시 지켜 `Haekii UI`와 충돌하지 않게 합니다.

1. **부품·토큰·아이콘은 `haekii-ui`가 항상 우선한다.**
   - 색·글꼴·모서리·그림자·재질·컴포넌트는 `@haekii-studio/ui-*`와 `--hkui-sys-*` / `--hkui-thm-*`만 사용합니다.
   - `impeccable`이 제안하는 임의 폰트 셀프호스팅, 새 색 팔레트 창작, `DESIGN.md` 신설, Tailwind 임의 유틸리티 덮어쓰기는 건너뜁니다.
2. **공간·위계·마감·검증 절차는 `impeccable`과 [시각 트리아지 프로토콜](references/visual-triage-protocol.md)을 따른다.**
   - 제품 UI는 기본 모드를 **`Operate`**(문서·가이드는 **`Read`**)로 둡니다.
   - 다수 화면을 다듬을 때는 인지 부하를 줄이기 위해 **전 화면 캡처 공유 → 핵심 2~3개 후보 선별 → 1건 집중 Before/After 스케치 합의 → 구현·실측 검증** 순서로 한 화면씩 닫습니다.
3. **컴포넌트 결함은 앱에 임시 패치하지 않고 즉시 `Haekii UI`로 환류한다.**
   - 화면 배치·조합·밀도 문제는 제품 저장소(`web/`)에서 고칩니다.
   - 버튼·입력·표·사이드바·모달·토큰 자체의 버그나 누락은 앱에 `!important`나 하드코딩 CSS로 덮지 않고 `haekii-studio/ui`에서 근본 수정합니다. 상세 판정 기준은 [references/flywheel-protocol.md](references/flywheel-protocol.md)를 따릅니다.
4. **완성도가 검증된 제품 화면은 `Haekii UI` `Templates`로 수확한다.**
   - 실제 제품에서 만족도가 검증된 화면이 나오면 제품 고유 데이터만 범용 도메인으로 중화해 `haekii-studio/ui`의 `Templates` 플레이그라운드에 레퍼런스로 반영합니다.

---

## 2단계: 작업 유형별 실행 매핑

| 작업 유형 | 호출 조합 | 핵심 산출물 |
| --- | --- | --- |
| **새 화면 설계 · 구현** | `haekii-ui` + `impeccable` (`shape` → `layout` → `polish`) | 데이터 성격에 맞는 뼈대 확정 → `@haekii-studio/ui-*` 조립 → 상태(로딩·빈 상태·오류) 및 모바일 전환 마감 |
| **기존 화면 다듬기** | `impeccable` (`critique` → `distill` / `layout` / `polish`) + [시각 트리아지 프로토콜](references/visual-triage-protocol.md) | 전 화면 캡처 → 핵심 2~3건 선별 → 1건 집중 Before/After 스케치 합의 → 수정 · 실측 검증 |
| **모바일 · 접근성 보강** | `impeccable` (`adapt` + `harden`) + [시각 트리아지 프로토콜](references/visual-triage-protocol.md) | 390px·360px 오버플로·터치 타깃(36~44px)·키보드 포커스·스크린 리더 이름·`reduced-motion` 실측 점검 |
| **배포 전 전수 점검** | `impeccable` (`critique` + `audit`) + [시각 트리아지 프로토콜](references/visual-triage-protocol.md) | 전 화면 갤러리 공유 → 우선순위(P0~P3) 진단 → 소수 선별 · 단계별 개선 |

---

## 3단계: 완료 체크와 선순환 연결

화면 작업이 끝나면 아래 3가지를 확인합니다.

1. **제품 검증**: 대상 프로젝트의 `pnpm check`(타입·린트·빌드)를 통과하고 데스크톱·모바일 및 라이트·다크에서 깨짐이 없는지 확인합니다.
2. **환류 기록**: 작업 중 발견한 `Haekii UI` 컴포넌트·토큰 결함이 있다면 [references/flywheel-protocol.md](references/flywheel-protocol.md) 절차로 즉시 수정하거나 이슈로 남깁니다.
3. **레퍼런스 승격 판단**: 사용자가 완성도를 인정한 화면은 범용 도메인으로 중화해 `Haekii UI` `Templates` 후보로 제안합니다.

---

## 추후 제거 · 교체 방법

`Haekii UI`의 `Templates`와 화면 패턴 레퍼런스가 충분히 축적되어 외부 `impeccable`이 더 이상 필요 없어지면 아래 둘 중 하나로 깔끔히 정리합니다.

- **내재화 전환**: 이 스킬의 0단계(`impeccable` 설치 안내)와 2단계 외부 명령 표를 `Haekii UI` `Templates` 참조 절차로 교체해 새 버전을 발행합니다.
- **완전 제거**: 각 프로젝트의 `.agents/skills/ui-craft/`를 삭제합니다. (제품 코드에는 남는 의존성이 0입니다.)
