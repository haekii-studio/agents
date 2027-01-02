---
name: frontend-react
description: "React · Vite · TanStack Router/Query 프론트엔드 화면, 상태, 라우팅, UI를 추가·수정할 때 읽는 핵심 규칙과 검증 체크리스트입니다."
tags: [frontend, react, fsd]
---

# 프론트엔드 규칙 (React · TanStack Router · TanStack Query)

심화 아키텍처 기준·용어집은 `frontend-engineering` 스킬, 컴포넌트·토큰 규약은 `haekii-ui` 스킬, PWA 기능은 `pwa-engineering` 스킬을 불러 확인합니다. 신규 프로젝트 초기 세팅은 `project-setup` 스킬을 사용합니다.

## 1. FSD v2.1 레이어 경계와 코로케이션

단방향 의존성(`app → pages → widgets → features → entities → shared`)을 지킵니다.

- **`pages/`와 URL 1:1 매핑**: `src/pages/` 아래에 주소와 대응하는 라우트 슬라이스를 둡니다. 자동 생성 파일(`routeTree.gen.ts`)은 직접 수정하지 않습니다.
- **코로케이션 우선**: 한 화면에서만 쓰는 UI·상태·API 코드는 해당 라우트 폴더 안에 둡니다. 파일이 늘어날 때만 `ui/` · `model/` · `api/`로 나눕니다.
- **재사용 시점 승격**: 2곳 이상에서 필요해질 때만 하위 레이어(`widgets` · `features` · `entities` · `shared`)로 승격하고, 루트 `index.ts` 공개 API로만 노출합니다.
- **교차 참조 금지**: 같은 레이어의 다른 슬라이스를 참조하지 않고, 외부에서 슬라이스 내부 파일 경로를 직접 import하지 않습니다.

## 2. 상태 소유권 4분리와 파생 계산

| 상태 성격 | 소유자 |
| --- | --- |
| 공유·북마크·뒤로가기가 필요한 필터·탭·모달 | **URL (Router search params / route)** |
| 서버에서 온 원본 데이터 | **TanStack Query 캐시** (중앙 집중 쿼리 키, 변경 성공 시 무효화) |
| 저장 전 사용자 입력 초안 | **로컬 폼/초안 상태** (실패해도 초안 유실 금지) |
| 열림/닫힘·포커스 등 일시 UI 상태 | **컴포넌트 로컬 `useState`** |

- **파생 값 `useEffect` 금지**: 필터링·정렬·합계처럼 기존 상태로 계산되는 값은 `useEffect` + `setState`로 동기화하지 않고 렌더 중 계산(또는 `useMemo`)합니다.
- **라우트 선로딩**: `loader`에서 쿼리를 미리 데워 전환 깜빡임을 줄이고, 목록 위 상세/작성 모달은 URL 마스킹을 우선 검토합니다.
- **렌더링 원칙**: SPA·CSR을 기본으로 두고 라우트 자동 코드 분할과 이미지 CLS 0을 유지합니다.

## 3. UI · 디자인 시스템 · 상태 화면

- 프로젝트가 `@haekii-studio/ui-react`를 쓰면 원시 `<input>` · `<select>` · `<textarea>` · `<table>` 대신 디자인 시스템 컴포넌트와 `--hkui-sys-*` 토큰을 사용합니다(세부 속성은 `haekii-ui` 스킬 확인).
- 초기 로딩, 정상 빈 상태, 검색 결과 없음, 오류 상태를 서로 섞지 않고 명확히 구분합니다.
- 임의 팔레트 하드코딩이나 인라인 스타일 덮어쓰기를 피하고 `tabular-nums`, 말줄임, `prefers-reduced-motion`을 점검합니다.

## 4. 화면 · 슬라이스 추가 절차

1. URL 경로와 모달/마스킹 여부를 확정하고 `src/pages/` 아래 슬라이스를 만듭니다.
2. API 계약 타입에 맞춰 쿼리 옵션·변경 훅과 로컬 초안을 코로케이션으로 연결합니다.
3. 2곳 이상 공유되는 조각만 하위 레이어로 승격하고 `index.ts`로 노출합니다.
4. 로딩·빈 상태·검색 없음·오류·반응형·다크 모드·키보드 접근성(`Esc` 닫기, 포커스 링)을 점검합니다.
5. `typecheck` · `lint` · `build`를 실행해 통과를 확인합니다.

## 5. 점검 체크리스트

- [ ] `pages` 형제 참조, 동일 레이어 교차 참조, 슬라이스 내부 경로 직접 import가 없는가?
- [ ] 파생 상태를 `useEffect` + `setState`로 동기화하지 않았는가?
- [ ] 변경(`useMutation`) 성공 후 관련 쿼리 키를 무효화하는가?
- [ ] 데스크톱·모바일 가로 넘침, 라이트·다크 대비, 배율 확대 깨짐이 없는가?
- [ ] 이미지 업로드·점진 로딩이 있으면 `media-pipeline` 스킬을 확인했는가?
