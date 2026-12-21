---
name: media-pipeline
description: "프로젝트 AGENTS.md에 media-pipeline 사용이 명시되어 있거나 사용자가 명시적으로 호출했을 때 사용합니다. Active Storage 3계층(storage_blobs · storage_blob_variants · storage_attachments), sharp 단일 패스 지배적 색상·WebP 파생 변형, CAS 불변 캐시, 캐시 인식 SmoothImage 점진 로딩 규약입니다."
---

# 미디어 · 파일 스토리지 파이프라인 표준 (`media-pipeline`)

## 1. 목적과 적용 범위

웹·서버 프로젝트에서 파일 첨부, 썸네일, 프로필·아트워크 이미지를 구현할 때 다음 네 가지 품질을 보장합니다.

1. **레이아웃 시프트 0 (`CLS = 0`)**: 원본 해상도(`width`, `height`)를 서버에서 확정해 브라우저가 첫 페인트에 비율을 예약합니다.
2. **깜빡임 없는 점진 표시**: 캐시에 없는 이미지는 지배적 색상(`dominant_color`) 또는 저대비 테마 스켈레톤을 먼저 보여 주고, 디코딩이 끝난 뒤 서서히 전환합니다. 이미 캐시된 이미지는 애니메이션 없이 즉시 표시합니다.
3. **대역폭 최적화**: 목록·카드·채팅 말풍선에는 작은 WebP 파생 이미지(`thumb_400.webp`)를, 확대 보기에는 중간 해상도(`display_1280.webp`)를, 다운로드에만 원본을 사용합니다.
4. **중복 제거와 저장소 교체 유연성**: Active Storage 3계층 테이블로 바이너리(Blob)·파생 변형(Variant)·도메인 소유 관계(Attachment)를 분리합니다.

---

## 2. 데이터베이스 3계층 구조 (Active Storage 패턴)

모든 파일 업로드는 각 도메인 테이블에 바이너리 경로를 흩뿌리지 않고 `storage` 바운디드 컨텍스트의 3개 정규화 테이블을 중심으로 기록합니다.

| 테이블 | 역할 | 핵심 제약 |
| --- | --- | --- |
| `storage_blobs` | 물리 바이너리 1건과 메타데이터(`storage_driver`, `storage_key`, `checksum_sha256`, `mime_type`, `size_bytes`, `width`, `height`, `dominant_color`, `metadata_json`) | `UNIQUE (storage_driver, checksum_sha256) WHERE deleted_at IS NULL` 로 동일 바이너리 중복 제거 |
| `storage_blob_variants` | 블롭의 파생 이미지(`blob_id`, `variation_digest`, `storage_driver`, `storage_key`, `mime_type`, `size_bytes`, `width`, `height`) | `UNIQUE (blob_id, variation_digest)` · `ON DELETE CASCADE` |
| `storage_attachments` | 도메인 레코드와의 다형적 연결(`blob_id`, `owner_type`, `owner_id`, `name`, `position`, `uploaded_by_user_id`) | `blob_id REFERENCES storage_blobs(id) ON DELETE RESTRICT`, `INDEX (owner_type, owner_id, name, position)` |

### 읽기 성능용 브리지 컬럼 원칙

- 채팅 타임라인처럼 50건 이상 한꺼번에 조회하는 도메인 테이블(`chat_attachments`, `app_files`)에는 `blob_id` 외래 키와 함께 `dominant_color`, `has_thumbnail`, `has_display_variant`를 읽기 브리지로 둘 수 있습니다.
- 단, 원본·변형의 진실 공급원(Single Source of Truth)과 중복 제거 판단은 반드시 `storage_blobs` / `storage_blob_variants`가 소유합니다.
- 추후 S3·R2 오브젝트 스토리지를 붙일 때는 `storage_driver` (`local_cas` | `s3` | `r2`)와 `BlobStoragePort` 구현체만 확장하며 상위 도메인 계약은 바꾸지 않습니다.

---

## 3. 서버 업로드 · 이미지 처리 규약 (`sharp`)

### 실행 경계 (트랜잭션 분리)

1. **트랜잭션 밖**: 원본 바이트 CAS 기록(`putBlob`) → 기존 `checksum_sha256` 조회로 중복 히트 여부 확인.
2. **트랜잭션 밖**: 신규 또는 미분석 래스터 이미지에 한해 `ImageProcessorPort` (`SharpImageProcessor`) 실행 → 파생 WebP 바이트 CAS 기록.
3. **단일 쓰기 트랜잭션 안**: `storage_blobs` · `storage_blob_variants` · `storage_attachments` 저장.

### `sharp` 처리 기준

- **허용 MIME 화이트리스트**: `image/png`, `image/jpeg`, `image/jpg`, `image/webp`, `image/gif`, `image/avif`만 처리합니다. `image/svg+xml`이나 문서는 절대 래스터화하지 않고 `null`을 반환합니다.
- **디컴프레션 폭탄 방지**: `limitInputPixels: 40_000_000`, `failOn: "none"`을 항상 지정합니다.
- **EXIF 회전 보정**: `.rotate()`를 호출해 시각적 방향을 맞추고, EXIF `orientation`이 `5~8`이면 `width`와 `height`를 교환해 기록합니다.
- **지배적 색상 추출**: `resize(64, 64, { fit: "inside", withoutEnlargement: true }).flatten({ background: { r: 238, g: 240, b: 244 } }).stats()`의 `dominant` RGB를 소문자 `#rrggbb`로 저장합니다.
- **파생 변형 2종**:
  - `thumb_400.webp`: 최대 400px (`fit: "inside", withoutEnlargement: true`), WebP `quality: 80`. 카드·목록·채팅 말풍선용.
  - `display_1280.webp`: 원본 긴 변이 1280px 초과이거나 비-WebP 350KB 초과일 때만 생성, 최대 1280px, WebP `quality: 82`. 라이트박스·상세 보기용.
- **실패 안전성**: 손상된 파일로 `sharp`가 실패해도 업로드 전체를 실패시키지 않고 경고 로그 후 메타데이터 없이 원본만 저장합니다.

### HTTP 서빙 · 캐시 · 보안 계약

- 엔드포인트는 `?variant=thumb_400.webp` 또는 `?variant=display_1280.webp` 쿼리를 허용하며, 해당 변형이 없으면 원본으로 안전하게 폴백합니다.
- CAS 블롭과 파생 변형은 해시 기반 불변 자원이므로 다음 헤더를 항상 반환합니다.
  - `ETag: "<storageKey>"` (`If-None-Match` 일치 시 `304 Not Modified`)
  - `Cache-Control: private, max-age=31536000, immutable`
  - `X-Content-Type-Options: nosniff`
  - `Content-Security-Policy: sandbox; default-src 'none'`
- `SAFE_INLINE_IMAGE_MIMES`에 속한 래스터 이미지만 `Content-Disposition: inline`으로 서빙합니다. `image/svg+xml` 등 스크립트 실행 가능 형식은 반드시 `application/octet-stream` + `attachment`로 내려받게 합니다.

---

## 4. 프론트엔드 점진 로딩 규약 (`<SmoothImage>` & 정적 아트워크)

### 핵심 원칙: 캐시 히트 시 과한 페이드 금지

| 상황 | 표시 동작 |
| --- | --- |
| **캐시 히트** (세션 메모리 `Set` 등록 또는 마운트 직후 `img.complete && img.naturalWidth > 0`) | `data-cached=""` + `data-loaded=""`를 첫 페인트 전에 동기 확정. `transition: none`으로 **즉시 표시**. |
| **캐시 미스 + `dominantColor` 있음** | `dominantColor`를 배경으로 깔고(다크 모드에서는 `color-mix`로 명도를 52% 수준으로 완화해 눈부심 방지), `onLoad` + `img.decode()` 완료 후 `260ms ease-out`으로 페이드인. |
| **캐시 미스 + `dominantColor` 없음** | 테마 기반 저대비 스켈레톤(`--hkui-sys-color-surface-lowered` + 6% 명도 쉬머)을 표시한 뒤 디코딩 완료 시 `260ms ease-out`으로 페이드인. |
| **정적 아트워크(`DitherArtwork`, 빈 상태 일러스트)** | 동일한 캐시 인식 규칙을 적용합니다. 최초 미캐시 방문에만 부드럽게 등장하고 재방문에는 즉시 그려집니다. |
| **모션 감소 설정(`prefers-reduced-motion: reduce`)** | 쉬머 애니메이션과 투명도 전환을 모두 즉시 비활성화합니다. |

### 용도별 URL 선택

- 목록·말풍선·썸네일: `src={item.thumbnailUrl ?? item.url}`, `fallbackSrc={item.thumbnailUrl ? item.url : undefined}`
- 라이트박스·큰 미리보기: `src={item.displayUrl ?? item.url}`, `fallbackSrc={item.displayUrl ? item.url : undefined}`
- 원본 다운로드 버튼: 항상 원본 `href={item.url}` `download={item.fileName}`

---

## 5. 검증 체크리스트

- [ ] `storage_blobs`, `storage_blob_variants`, `storage_attachments` 마이그레이션이 멱등(`IF NOT EXISTS`)하게 적용되는가?
- [ ] 동일 파일 2회 업로드 시 `storage_blobs` 행과 `sharp` 인코딩이 1회만 수행되는가?
- [ ] SVG 업로드 시 `sharp`를 건너뛰고 다운로드 응답이 `attachment` + `sandbox` CSP로 차단되는가?
- [ ] `?variant=thumb_400.webp`가 `image/webp`, `ETag`, `Cache-Control: private, max-age=31536000, immutable`을 반환하고 `If-None-Match`에 `304`로 응답하는가?
- [ ] 프론트엔드에서 최초 로드 시 지배적 색/스켈레톤 → 부드러운 전환이 동작하고, 재진입(캐시 히트) 시 깜빡임·재애니메이션 없이 즉시 표시되는가?
