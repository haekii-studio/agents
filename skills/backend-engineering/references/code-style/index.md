---
title: 코드 스타일과 네이밍
summary: 백엔드 코드의 역할별 네이밍, 불변성과 상태 변경, 예외·import 위생, 코드 품질 도구 역할 분리 기준입니다.
order: 9
icon: code
---

## 역할별 네이밍 규칙

| 영역 | 구성 요소 | 네이밍 규칙 | 예시 |
| --- | --- | --- | --- |
| 공개 계약 | 컨텍스트 진입 인터페이스 | `*Facade` | `UserFacade`, `FileFacade` |
| 공개 계약 | 확장 포인트 인터페이스 | `*Spi` | `SearchSpi`, `SeedFormatSpi` |
| 공개 계약 | 공개 값 타입·열거형 | 접미사 없이 업무 명사 | `UserSummary`, `AttachedFile` |
| `application` | HTTP 진입점 | `*Controller` | `FileController`, `RoleController` |
| `application` | 유스케이스 조율 | `*Service` | `FileService`, `NotificationService` |
| `application` | 읽기 전용 조회 포트 | `*Query` | `FileQuery`, `NotificationQuery` |
| `application` | 요청·응답 DTO 묶음 | `*Requests`, `*Views` | `FileRequests`, `FileViews` |
| `application` | 컨텍스트 전용 에러 코드 | `*ErrorCode` | `FileErrorCode`, `AuthErrorCode` |
| `application` | 정기 작업·에이전트 진입점 | `*Scheduler`, `*McpTools` | `UploadCleanupScheduler`, `FileMcpTools` |
| `domain` | 엔티티·값 객체 | 접미사(`Entity`, `Model`) 없이 업무 명사 | `Attachment`, `PendingUpload`, `ImageTraits` |
| `domain` | 영속성 포트 인터페이스 | `*Repository` (애그리거트 루트 단위) | `AttachmentRepository`, `UserRepository` |
| `infrastructure` | 기술 구현체 | 기술 접두사 + 포트 이름 | `JooqAttachmentRepository`, `S3ObjectStorage` |
| `infrastructure` | 프레임워크·외부 연동 설정 | `*Config` | `PersistenceConfig`, `StorageConfig` |

- 도메인 모델 이름에 `Entity`, `Vo`, `Dto` 같은 기술 접미사를 붙이지 않고 업무 낱말 그대로 씁니다.
- 구현체에는 실제 기술 이름을 접두사로 붙여 인터페이스와 구현체를 한눈에 구분합니다.

## 불변성과 상태 변경

- 필드를 무분별하게 여는 범용 `setter`를 금지합니다. 상태 변경은 의도가 드러나는 도메인 메서드(예: `bind`, `expire`, `rename`)로 수행하며, 불변식 검증을 그 메서드 안에 둡니다.
- 요청·응답 DTO와 값 객체는 불변 타입으로 작성합니다. 컬렉션 필드는 생성 시점에 불변 컬렉션으로 방어 복사해 외부에서 변경하지 못하게 합니다.
- 의존성 주입은 생성자 주입만 사용합니다. 필드 주입은 금지합니다.

## import와 제어 흐름 위생

- 와일드카드(`*`) import, 중복 import, 미사용 import를 금지합니다.
- 빈 `catch` 블록이나 최상위 오류(`Throwable`, `Error`)를 통째로 삼키는 코드를 금지합니다. 예외를 의도적으로 무시해야 하는 드문 경우에만 `ignored` 같은 명시적 변수명과 주석을 남깁니다.
- `switch` 분기에는 누락된 케이스(`default` 또는 exhaustiveness 검사)를 처리하고 의도치 않은 fall-through를 금지합니다.
- 불필요한 불리언 비교(`== true`)와 중복 `if/else` 반환을 단순화합니다.

## 주석 작성 기준

주석은 코드가 **“무엇을 하는가(What)”**가 아니라 **“왜 이렇게 작성했는가(Why)”**를 남깁니다. 계층에 따라 도메인 주석과 기술 주석의 자리를 분명히 나눕니다.

| 계층 | 주석 성격 | 담는 내용 | 금지 사항 |
| --- | --- | --- | --- |
| `domain` · `application` | **도메인 주석** (업무 언어) | 왜 이 비즈니스 규칙·권한·정책·기준값이 필요한가 | DB·HTTP·프레임워크 등 기술 용어 혼입 |
| `infrastructure` · `shared` | **기술 주석** (정확한 기술 용어) | 보안·성능·트랜잭션 경계·외부 제약·예외 조인 사유 | 추상적 비유로 실제 기술 제약 누락 |

- **필수 주석**: 의도적 예외 무시(빈 `catch`), 린트·타입 억제, 보안 가드·외부 제약 우회, 컨텍스트 간 예외 `JOIN`, 외부 I/O의 트랜잭션 분리, 비자명한 도메인 정책 기준값에는 반드시 1~2문장으로 사유를 남깁니다.
- **권장 주석**: 공개 계약(`*Facade`, `*Spi`, 포트)과 핵심 도메인 메서드의 1~2줄 역할·전제 조건 요약, 3단계 이상 복잡한 흐름의 구간 제목 주석은 허용합니다.
- **금지 주석**: 코드를 그대로 번역한 반복 주석(`// 이름을 저장한다`), 타입 시그니처와 중복되는 기계적 JSDoc 태그 나열, 죽은 코드의 주석 처리를 금지합니다.
- **형식**: 프로젝트 기본 언어(한국어)로 1~2문장 이내로 쓰고, 배경이 길어지면 ADR 문서 링크로 위임합니다.

## 코드 품질 도구와 예외 처리 원칙

- **역할 분리**: 포맷터(들여쓰기·줄바꿈·import 정리), 컨벤션 린터(명명·결함 유발 패턴), 정적 결함 분석기는 같은 항목을 겹쳐 검사하지 않게 역할을 나눕니다.
- **무경고 원칙**: 린트·컨벤션 검사의 경고 허용치는 `0`으로 유지합니다.
- **생성 코드 제외**: 스키마나 API 명세에서 자동 생성된 코드는 모든 코드 품질 검사 대상에서 제외합니다.
- **예외 사유 기록**: 정적 분석이나 린트 규칙을 개별 제외(suppression)할 때는 설정 파일에 사유를 주석으로 남깁니다.
- **테스트 명명**: 프로덕션 코드는 영문 식별자를 따르되, 테스트 메서드 이름은 검증 대상을 바로 읽을 수 있도록 한국어 문장을 허용합니다.

스택별 구현: [springboot.md](springboot.md) · [nestjs.md](nestjs.md)
