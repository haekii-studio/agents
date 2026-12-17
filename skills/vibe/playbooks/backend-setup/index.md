---
title: 백엔드 프로젝트 구성
summary: 새 백엔드 서버를 단일 프로젝트, shared와 첫 모듈, 마이그레이션, 품질 검사, 에이전트 지침까지 갖춰 세팅하는 공통 절차입니다.
order: 1
icon: rocket
---

스택별 구현: [springboot.md](springboot.md) · [nestjs.md](nestjs.md)

규칙 상세는 아래 레퍼런스를 따르며, 이 플레이북에서는 실행 순서만 다룹니다.

- [표준 라이브러리](../../../backend-engineering/references/standard-libraries/index.md)
- [디렉토리·패키지 구조](../../../backend-engineering/references/directory-structure/index.md)
- [API 설계](../../../backend-engineering/references/api-design/index.md)
- [에러 처리](../../../backend-engineering/references/error-handling/index.md)
- [데이터 접근](../../../backend-engineering/references/data-access/index.md)
- [코드 스타일과 네이밍](../../../backend-engineering/references/code-style/index.md)

## 1. 런타임과 빌드 초기화

1. 언어 런타임 버전을 프로젝트 설정 파일에 명시해 로컬·CI·배포 환경을 일치시킵니다.
2. 단일 프로젝트 구조로 시작하고, 빌드 래퍼와 배포 산출물 이름을 고정합니다.

## 2. 표준 라이브러리 등록

[표준 라이브러리](../../../backend-engineering/references/standard-libraries/index.md) 기준에 맞춰 웹 API, 인증·인가, 입력 검증, 데이터 접근, 스키마 마이그레이션, OpenAPI 명세, 테스트 의존성을 추가합니다.

- 기능이 아직 필요하지 않은 선택 영역(실시간 통신, 메일, 오브젝트 스토리지 등)은 필요한 시점에 추가합니다.

## 3. 스키마 마이그레이션과 데이터 접근 연결

[데이터 접근](../../../backend-engineering/references/data-access/index.md) 기준에 따라 초기 스키마 마이그레이션과 코드 생성을 연결합니다.

1. 초기 스키마 마이그레이션 파일(`V1__...`)을 만들고 버전 순서대로 관리합니다.
2. 스키마 기반 코드 생성을 사용하는 경우 빌드 시 자동 생성되게 연결하고, 생성 산출물은 버전 관리에서 제외합니다.

## 4. 코드 품질 도구 설정

[코드 스타일과 네이밍](../../../backend-engineering/references/code-style/index.md) 기준에 맞춰 포맷터, 컨벤션 검사, 정적 분석 도구를 빌드에 연결합니다.

- 경고 허용치를 0으로 두어 검사 실패가 바로 드러나게 합니다.
- 자동 생성된 코드는 검사 대상에서 제외합니다.

## 5. 환경 설정 · 프로필 · OpenAPI 경로 분리

1. 공통 기본 설정 파일과 로컬 개발·테스트 전용 설정 파일을 분리합니다.
2. 배포 환경마다 달라지는 값(포트, DB 접속 정보, CORS 허용 출처, 외부 키 등)은 환경변수로 바인딩합니다.
3. OpenAPI 명세 노출 경로(`/api/openapi`)와 대상 경로(`/api/v1/**`)를 고정해 프론트엔드 계약 생성과 연결할 수 있게 둡니다.
4. 필요한 환경변수 키와 설명을 담은 `.env.example`을 저장소에 두고, 실제 `.env`와 로컬 데이터 디렉토리는 `.gitignore`에 추가합니다.

## 6. `shared/` · 첫 모듈 · 경계 테스트 구성

1. [디렉토리·패키지 구조](../../../backend-engineering/references/directory-structure/index.md)와 [에러 처리](../../../backend-engineering/references/error-handling/index.md)에 맞춰 `shared/`(전역 예외 처리, 공통 에러 코드, 시간·웹 설정, 헬스체크 엔드포인트)를 구성합니다.
2. 첫 업무 컨텍스트(모듈) 패키지의 공개 진입점(`*Facade`)과 `application/` · `domain/` · `infrastructure/` 기본 골격을 만듭니다.
3. 컨텍스트·계층 간 의존성 경계를 자동으로 검사하는 아키텍처 테스트를 추가합니다.
4. 빠른 단위 테스트와 외부 연동·DB를 쓰는 통합 테스트를 분리해 실행할 수 있게 구성합니다.

## 7. 에이전트 지침(`fullstack`)과 `AGENTS.md` 연결

백엔드 단독 저장소라면(모노레포는 루트에서 한 번만 구성) 프로젝트에 필요한 스킬을 설치하고 [에이전트 컨텍스트 구성](../agent-context/index.md) 절차에 따라 `AGENTS.md`와 `CLAUDE.md`를 세팅합니다.

## 8. 동작 확인

- [ ] 포맷·린트·정적 분석·단위 테스트(경계 테스트 포함)·통합 테스트가 모두 통과하는가?
- [ ] 로컬 개발 프로필로 서버를 띄웠을 때 헬스체크 엔드포인트와 OpenAPI 명세가 정상 응답하는가?
- [ ] 루트 `AGENTS.md`에 스택과 검증 명령이 정확히 기록되어 있는가?
