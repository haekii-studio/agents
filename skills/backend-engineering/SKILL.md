---
name: backend-engineering
description: "프로젝트 AGENTS.md에 백엔드 구현 기준 사용이 명시되어 있거나 사용자가 명시적으로 호출했을 때 사용합니다. 패키지·디렉토리 구조, 구성 요소와 실행 흐름, API 설계, 오류 처리, 데이터 접근(경량 CQRS), 표준 라이브러리, 코드 스타일 기준입니다."
---

# 백엔드 엔지니어링

프로젝트의 `AGENTS.md`에 별도 프로젝트 규칙이 있으면 그 규칙을 우선합니다. 공통 기준(`index.md`)을 먼저 읽고, 프로젝트 스택에 해당하는 구현 파일만 함께 읽습니다. 상시 제약과 API 추가 체크리스트는 `backend-nestjs` / `backend-springboot` 규칙을, 신규 서버 초기 세팅은 `project-setup` 스킬을 따릅니다.

스택별 구현 파일: `springboot.md` · `nestjs.md`

## 레퍼런스

- [디렉토리·패키지 구조](references/directory-structure/index.md): 백엔드 소스를 업무 영역(컨텍스트)과 기술 기반 영역(`shared`)으로 분리하는 구조 기준과 의존성 경계 규칙
- [구성 요소와 실행 흐름](references/components-and-flow/index.md): 컨텍스트 내부 계층별 구성 요소의 책임, 호출 방향, 금지 규칙
- [API 설계](references/api-design/index.md): 백엔드 HTTP API 경로, 상태 코드, 요청·응답 형식, 목록 페이징, OpenAPI 명세 계약
- [에러 처리](references/error-handling/index.md): `application/problem+json` 에러 응답, 예외 분류, 에러 코드, 요청 추적(`traceId`)
- [데이터 접근](references/data-access/index.md): 스키마 마이그레이션, 명령(쓰기)·조회(읽기) 분리, 컨텍스트 간 테이블 접근, 시간·트랜잭션 규칙
- [표준 라이브러리](references/standard-libraries/index.md): 백엔드 서버에서 표준 도구를 지정하는 기능 영역과 도입 원칙
- [코드 스타일과 네이밍](references/code-style/index.md): 역할별 네이밍, 불변성과 상태 변경, 예외·import 위생, 코드 품질 도구 역할 분리

## 용어집 (최하위 기준)

- [백엔드 용어집](glossary/index.md): 이 영역 지침에서 쓰는 핵심 용어 정의와 스택별 매핑

## 품질 점수(`myScore`)와 피드백

- frontmatter에 `myScore`(`4~5` 기본 기준, `2~3` 참고 기준, `1` 적용 보류)가 있으면 그 강도로 적용합니다.
- 지침대로 구현했는데 오류가 나거나 사용자가 결과물을 명시적으로 거절한 경우에만 턴 끝에 한 줄로 `feedback` 스킬 기록 여부를 묻습니다.
