# 제품 ↔ Haekii UI 선순환 환류 · 템플릿 승격 규약

제품을 만들면서 `Haekii UI`를 함께 키우는 두 갈래 환류(결함 수정 / 완성 장면 수확) 절차입니다.

## 1. 수정 위치 판정표 (앱 수정 vs Haekii UI 환류)

문제를 발견하면 코드를 고치기 전에 먼저 원인 위치를 가릅니다.

| 증상 예시 | 수정 위치 | 원칙 |
| --- | --- | --- |
| 페이지 구획 배치, 여백 밀도, 툴바 버튼 수, 도메인 전용 카드 조합 | **제품 저장소 (`web/`)** | `--hkui-sys-*` 토큰과 기존 컴포넌트 조합으로 해결 |
| `.hkui-button[hidden]` 미동작, 다크 모드 대비 부족, 포커스 링 잘림, 키보드 탐색 오류, 테마 토큰 결함 | **`haekii-studio/ui` (`packages/ui`, `react`, `angular`)** | 앱에 `!important` 임시 패치 금지. CSS 우선 · 세 구현 동시 수정 후 `pnpm check` 통과 |
| 여러 제품에서 반복될 새 공통 컴포넌트나 변형 필요 | **`haekii-studio/ui` 이슈 또는 PR** | 우선 앱에 토큰 기반 얇은 로컬 래퍼로 격리하고 2개 이상 제품에서 검증되면 승격 |

### 로컬 도그푸딩 왕복 루프 (제품 개발 중 즉시 반영할 때)

1. `haekii-studio/ui`에서 `packages/ui/src/styles/`(및 필요 시 `wc` · `react` · `angular`)를 수정하고 루트 `pnpm check`를 통과시킵니다.
2. 제품 `web/`에서 즉시 확인이 필요하면 임시로 `pnpm.overrides` 또는 `link:../ui/packages/{ui,react}`로 로컬 빌드를 연결해 확인합니다(커밋 전 정식 배포 버전으로 복원).
3. `haekii-studio/ui`에 변경이 쌓이면 버전을 올려 배포하고, 제품 `web/package.json`의 `@haekii-studio/ui*` 버전을 갱신합니다.

---

## 2. 완성 화면 → `Haekii UI` `Templates` 수확 절차

제품에서 사용자와 팀이 "이 화면은 완성도가 높다"고 인정한 화면이 나오면, 다음 제품이 첫 타석부터 그 품질을 출발점으로 삼도록 `haekii-studio/ui`의 `Templates` 플레이그라운드로 승격합니다.

### 승격 조건

- 실제 제품에서 데스크톱(`1440px`)·모바일(`390px`), 라이트·다크, 3테마(`modern` · `retro` · `soft`) 검증을 마친 화면
- 특정 제품에만 묶이지 않는 범용 화면 유형(인증 · 목록/표 · 워크스페이스 · 목록-상세 · 설정 · 대화 등)

### 수확 체크리스트

1. **도메인 중화 (필수)**: 사내 이름, 특정 서비스명, 실제 API 경로·키·실명·URL을 모두 제거하고 범용 도메인(프로젝트 · 문서 · 일정 · 과제 · 계정)으로 교체합니다.
2. **순수 `Haekii UI` 조립 확인**: 앱 전용 CSS 변수나 외부 아이콘 래퍼 의존을 제거하고 `@haekii-studio/ui` 컴포넌트와 `--hkui-sys-*` 토큰만으로 동작하게 정리합니다.
3. **`haekii-studio/ui` 반영 위치**:
   - 메타 등록: `apps/site/src/shared/config/templates.ts`
   - 가이드·옵션·코드 정의: `apps/site/src/entities/template/`
   - 독립 iframe 미리보기: `apps/site/src/widgets/template-preview/`
4. **검증**: `haekii-studio/ui`에서 `pnpm check` 통과 및 `apps/site`에서 데스크톱·모바일, 라이트·다크, 3테마 육안 확인 후 로컬 커밋합니다.
5. **스킬 환류**: 새 템플릿이 올라가면 이 워크플로우(또는 `haekii-ui` 스킬)의 참고 목록에 연결하고, 원본 저장소 버전을 올려 전 프로젝트에 배포합니다.
