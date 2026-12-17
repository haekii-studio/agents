---
title: 디자인 시스템 도입과 갱신
summary: @haekii-studio/ui-* 스타일·코어·어댑터·에셋 패키지를 설치하고, 테마와 재질을 연결하고, 버전을 갱신하는 절차
group: 플레이북
order: 1
icon: code
---

프로젝트가 이미 정한 디자인·기존 컴포넌트·사용자가 준 참고 화면이 있으면 그것을 우선합니다. 별도 지정이 없으면 해키 스튜디오의 표준 디자인 시스템인 `haekii-ui`(`@haekii-studio/ui-*`, 문서 `https://ui.haekii.org`)를 출발점으로 씁니다.

## 1. 패키지 설치

1. Git 상태와 현재 UI·디자인 결정을 먼저 확인합니다. 프로젝트가 이미 가진 디자인 시스템이 있으면 교체 전에 사용자에게 묻습니다.
2. 공통 기반 패키지(`@haekii-studio/ui`)와 프로젝트 스택에 맞는 어댑터 패키지 하나(웹 컴포넌트 단독 또는 프레임워크 어댑터)를 설치합니다.
3. 아이콘·빈 상태 일러스트·아바타가 필요하면 `@haekii-studio/ui/assets/{icons,avatars,empty-state}` 서브패스를 선택적으로 임포트합니다.
4. `haekii-ui` 제품 스킬이 프로젝트 또는 전역 환경에 없다면 함께 설치해 에이전트가 정확한 마크업·토큰·에셋 규약을 따르게 합니다.

## 2. 전역 스타일과 테마 연결

1. 앱 전역 스타일 진입 파일에서 `@haekii-studio/ui/styles.css`(또는 사용 중인 어댑터 패키지의 `styles.css`)를 한 번 불러옵니다. `retro`·`soft` 테마를 쓸 때는 해당 `themes/*.css`를 추가로 불러옵니다.
2. `@haekii-studio/ui`는 `theme`, `base`, `components`, `utilities` 캐스케이드 레이어를 사용하므로 유틸리티 CSS와 충돌 없이 공존합니다.
3. 문서 루트(`<html>`) 또는 영역 요소에 테마·색 모드·배율 속성을 선언합니다.

```html
<html lang="ko" data-hkui-theme="modern" data-hkui-color-scheme="light">
  <body>...</body>
</html>
```

- `data-hkui-theme`: `modern`(기본) · `retro` · `soft` 또는 프로젝트 커스텀 테마
- `data-hkui-color-scheme`: `light` · `dark` (생략 시 운영체제 설정)
- `data-hkui-scale`: 컴포넌트 크기 배율(`90` · `95` · `100` · `105` · `110`)

## 3. 커스터마이징과 제품 공용 컴포넌트 경계

- 컴포넌트의 생김새·간격·색상 조정은 `--hkui-thm-*` / `--hkui-sys-*` CSS 변수와 `.hkui-*` 규약을 통해 처리하고, 임의의 인라인 스타일로 내부 구조를 덮어쓰지 않습니다.
- 제품 고유 도메인 로직이 결합된 공용 UI는 `@haekii-studio/ui-*` 컴포넌트를 조합해 `src/shared/ui/` 또는 상위 레이어에 둡니다.
- 라우터·세션·API·메뉴·초안 저장 계약은 디자인 시스템이 아니라 앱의 `frontend-engineering` 계층이 소유합니다.

## 4. 갱신과 피드백 (도그푸딩)

- `@haekii-studio/ui-*` 버전 갱신은 사용자가 요청할 때 수행하며, 갱신 후 실제 화면에서 라이트·다크 테마와 주요 컴포넌트를 확인합니다.
- 개발 중 `@haekii-studio/ui-*`의 누락 컴포넌트, 토큰 오류, 접근성 결함을 발견하면 제품 코드에 임시 우회를 흩뿌리지 않고 `/build:feedback`(대상: `haekii-studio/ui`)으로 신호를 남기거나, 로컬 워크스페이스 링크 환경에서 원본을 개선해 반영합니다.
