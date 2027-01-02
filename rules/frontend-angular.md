---
name: frontend-angular
description: "Angular Standalone · Signals · FSD v2.1 프론트엔드 화면, 상태, 라우팅, UI를 추가·수정할 때 읽는 핵심 규칙과 검증 체크리스트입니다."
tags: [frontend, angular, fsd]
---

# 프론트엔드 규칙 (Angular · Signals)

심화 아키텍처 기준·용어집은 `frontend-engineering` 스킬, 컴포넌트·토큰 규약은 `haekii-ui` 스킬, PWA 기능은 `pwa-engineering` 스킬을 불러 확인합니다. 신규 프로젝트 초기 세팅은 `project-setup` 스킬을 사용합니다.

## 1. FSD v2.1 레이어 경계와 코로케이션

단방향 의존성(`app → pages → widgets → features → entities → shared`)을 지킵니다.

- **`pages/`와 URL 1:1 매핑**: 최상위 라우트에서 `pages/<slice>/routes.ts`를 지연 로딩으로 연결합니다. 모든 컴포넌트는 Standalone을 기본으로 합니다.
- **코로케이션 우선**: 특정 화면에서만 쓰는 컴포넌트·상태·API 코드는 해당 라우트 폴더에 두고, 파일이 늘어날 때만 `ui/` · `model/` · `api/`로 나눕니다.
- **재사용 시점 승격**: 2곳 이상 공유될 때만 `widgets` · `features` · `entities` · `shared`로 승격하고 루트 `index.ts`로만 노출합니다.
- **교차 참조 금지**: 같은 레이어의 다른 슬라이스를 참조하거나 슬라이스 내부 파일을 직접 import하지 않습니다.

## 2. 상태 소유권 4분리와 Signals 원칙

| 상태 성격 | 소유자 |
| --- | --- |
| 필터·탭·모달 등 공유·뒤로가기가 필요한 상태 | **Angular Router (params / queryParams)** |
| 서버에서 온 원본 데이터 | **서버 상태 캐시 서비스 (`HttpClient(withFetch())`)** |
| 저장 전 사용자 입력 초안 | **로컬 폼/초안 상태** (실패해도 초안 유실 금지) |
| 열림/닫힘·포커스 등 일시 UI 상태 | **컴포넌트 로컬 `signal()`** |

- **파생 값은 `computed()` 우선**: 필터링·정렬·합계는 `effect()` 안에서 다른 `signal`을 갱신하지 않고 `computed()`로 계산합니다.
- **입력 바인딩**: `withComponentInputBinding()`으로 라우트 파라미터를 신호 입력(`input()`)에 직접 연결합니다.
- **엄격 템플릿**: `strictTemplates: true`와 `ngc --noEmit`으로 템플릿 타입 오류를 빌드 전에 차단합니다.

## 3. UI · 디자인 시스템 · 상태 화면

- 프로젝트가 `@haekii-studio/ui-angular`를 쓰면 원래 HTML 요소에 붙는 디렉티브와 `--hkui-sys-*` 토큰을 사용합니다(세부 속성은 `haekii-ui` 스킬 확인).
- 초기 로딩, 정상 빈 상태, 검색 결과 없음, 오류 상태를 서로 섞지 않고 명확히 구분합니다.
- 임의 팔레트 하드코딩을 피하고 `tabular-nums`, 말줄임, `prefers-reduced-motion`을 점검합니다.

## 4. 화면 · 슬라이스 추가 절차

1. URL 경로와 지연 로딩 경계를 확정하고 `src/pages/<slice>/routes.ts`를 만듭니다.
2. 서버 상태 서비스와 로컬 `signal()`/`computed()`를 코로케이션으로 연결합니다.
3. 2곳 이상 재사용되는 조각만 하위 레이어로 승격하고 `index.ts`로 노출합니다.
4. 로딩·빈 상태·오류·반응형·다크 모드·키보드 접근성(`Esc` 닫기, 포커스 링)을 점검합니다.
5. `typecheck`(`ngc`) · `lint` · `build`를 실행해 통과를 확인합니다.

## 5. 점검 체크리스트

- [ ] `pages` 형제 참조, 동일 레이어 교차 참조, 슬라이스 내부 경로 직접 import가 없는가?
- [ ] 파생 상태를 `effect()` + `signal.set()`으로 동기화하지 않았는가?
- [ ] 변경 성공 후 관련 서버 상태 캐시를 무효화하거나 재조회하는가?
- [ ] 데스크톱·모바일 가로 넘침, 라이트·다크 대비, 배율 확대 깨짐이 없는가?
- [ ] 이미지 업로드·점진 로딩이 있으면 `media-pipeline` 스킬을 확인했는가?
