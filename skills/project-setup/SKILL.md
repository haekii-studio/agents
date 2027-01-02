---
name: project-setup
description: "새 저장소·모노레포·백엔드·프론트엔드 프로젝트를 초기 세팅하거나, docs/specs·docs/adr·이슈 트래커·@haekii-studio/ui-* 디자인 시스템을 처음 연결할 때 호출합니다."
---

# 프로젝트 초기 세팅 (`project-setup`)

신규 프로젝트나 기존 저장소의 초기 환경·폴더 구조·디자인 시스템·에이전트 문서를 세팅할 때 사용하는 다단계 절차 모음입니다. 일상 개발 규칙과 체크리스트는 해당 스택의 `rules/` 문서를 따릅니다.

## 레퍼런스

- [에이전트 문서 · SDLC 온보딩](references/onboarding/index.md): 저장소를 탐색한 뒤 사용자와 대화하며 `AGENTS.md`, `docs/rules/`, `docs/specs/`, `docs/adr/`, 이슈 트래커를 연결
- [모노레포 프로젝트 구성](references/monorepo-setup/index.md): 클라이언트(`web/` · `client/`)와 백엔드(`server/`)를 단일 저장소로 묶고 OpenAPI 계약·통합 실행·CI 연결
- [백엔드 프로젝트 구성](references/backend-setup/index.md): 새 백엔드 서버 초기 골격, 마이그레이션, 품질 도구, 경계 테스트 세팅 (`nestjs.md` · `springboot.md`)
- [프론트엔드 프로젝트 구성](references/frontend-setup/index.md): 새 프론트엔드 프로젝트 FSD 레이어, 라우터, 서버 상태, 품질 검사 세팅 (`react-tanstack.md` · `angular.md`)
- [디자인 시스템 도입과 갱신](references/packages/index.md): `@haekii-studio/ui-*` 설치, 테마 연결, 버전 갱신 절차

## 진행 원칙

- 이미 정해진 스택·폴더·디자인 시스템이 있으면 덮어쓰지 않고 프로젝트 규칙을 우선합니다.
- 초기 세팅이 끝난 뒤 일상 기능 개발은 `AGENTS.md`가 라우팅하는 `docs/rules/*.md`를 기준으로 진행합니다.
