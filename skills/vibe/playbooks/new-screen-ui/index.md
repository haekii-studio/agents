---
title: 새 화면·리소스 UI 설계
summary: haekii-ui 디자인 시스템과 프론트엔드 라우팅·상태 기준을 조합해 새 화면과 리소스 UI를 구성하는 절차
group: 플레이북
order: 2
icon: layouts
---

새 화면이나 리소스 UI를 만들 때는 아래 순서로 구조·표면·상태·컴포넌트를 확정합니다. 프로젝트가 이미 정한 디자인이나 참고 화면이 있으면 그것을 우선하고, 시각·컴포넌트 규약은 `haekii-ui` 스킬(`@haekii-studio/ui-*`, `https://ui.haekii.org`)을 단일 원천으로 따릅니다.

## 1. 앱 외곽과 페이지 배치 확정

1. 화면이 앱 셸 안에서 어느 공간·탐색 위치에 속하는지 정하고, 사이드바·브레드크럼·탭 구성을 `haekii-ui`의 탐색 컴포넌트(`sidebar-navigation`, `breadcrumb`, `tabs`) 기준으로 배치합니다.
2. 화면의 본문 유형(목록·표·상세·설정·작성·분할 패널)에 맞춰 헤더·툴바·본문·액션 영역의 위계를 고정합니다.

## 2. 리소스 패턴과 라우트 계약 연결

1. 리소스의 목록·상세·생성·수정을 어떤 패턴(목록-상세, 드릴다운, 라우팅 모달)으로 오갈지 정하고, URL 소유·초안 보존·마스킹 규칙은 [프론트엔드 라우팅 레퍼런스](../../../frontend-engineering/references/routing/index.md)를 따릅니다.
2. 상태 소유권(서버 캐시·URL·입력 초안·로컬 UI)과 검색 디바운스·요청 취소는 [상태 관리와 데이터 흐름](../../../frontend-engineering/references/state-and-data-flow/index.md)을 따릅니다.
3. 짧은 확인·입력·보조 작업 표면은 `haekii-ui`의 `modal-dialog`, `alert-dialog`, `drawer`, `bottom-sheet`, `popover` 중 문맥에 맞는 컴포넌트를 고릅니다.

## 3. 상태 화면과 적응형 전환 설계

1. 초기 로딩, 정상 빈 상태, 검색 결과 없음, 오류 상태는 서로 섞지 않고 `haekii-ui`의 `empty-state`(필요 시 `@haekii-studio/ui/assets` 일러스트), `callout`, `spinner`, `skeleton`, `toast`로 명확히 표현합니다.
2. 데스크톱과 모바일 뷰포트 간 탐색 전환, 터치 영역, 키보드 포커스와 `Esc` 닫기 흐름을 함께 설계합니다.

## 4. 토큰과 컴포넌트 조합

1. 색·면 위계·간격·글자·모서리는 임의 값을 하드코딩하지 않고 `@haekii-studio/ui` 토큰(`--hkui-thm-*` · `--hkui-sys-*`)과 의미 변형을 사용합니다.
2. 필요한 컴포넌트(`button`, `segmented-control`, `field`, `text-field`, `textarea`, `select`, `combobox`, `date-picker`, `card`, `table`, `badge`, `avatar`, `divider` 등)의 정확한 속성과 접근성 규약은 `haekii-ui` 스킬과 `https://ui.haekii.org` 문서를 먼저 확인합니다.
3. `@haekii-studio/ui-*`에 아직 없는 패턴이나 컴포넌트가 필요하면 임의 스타일을 흩뿌리지 말고 기존 토큰 위에 최소 제품 컴포넌트로 격리한 뒤 개선 후보로 기록합니다.

## 5. 마무리 검증

화면 구현을 마치면 [화면 다듬기와 검증](../ui-review/index.md) 체크리스트로 데스크톱·모바일, 라이트·다크 테마, 키보드·문구 상태를 확인합니다.
