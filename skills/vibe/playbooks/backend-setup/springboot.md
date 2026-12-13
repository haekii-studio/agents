---
title: 프로젝트 구성 (Spring Boot)
summary: Java 21 · Gradle · Spring Boot 4 · Flyway · jOOQ · 품질 도구까지 빈 서버가 바로 빌드·테스트되도록 세팅하는 절차입니다.
---

라이브러리 목록은 [표준 라이브러리](../../../backend-engineering/references/standard-libraries/springboot.md), 패키지 배치는 [디렉토리·패키지 구조](../../../backend-engineering/references/directory-structure/springboot.md), 데이터 접근·에러 처리·코드 스타일 규칙은 각 스택 레퍼런스를 따릅니다.

## 1. 프로젝트 초기화

단일 Gradle 프로젝트로 시작합니다. `settings.gradle`에 프로젝트 이름을 지정하고, `build.gradle`에 Java 21 툴체인·플러그인·고정 산출물 이름을 등록합니다.

```groovy
// settings.gradle
rootProject.name = 'server'
```

```groovy
// build.gradle
plugins {
    id 'java'
    id 'org.springframework.boot' version '4.1.1'
    id 'io.spring.dependency-management' version '1.1.7'
    id 'checkstyle'
    id 'com.diffplug.spotless' version '8.8.0'
    id 'com.github.spotbugs' version '6.5.9'
    id 'org.jooq.jooq-codegen-gradle' version '3.21.6'
}

group = 'com.example'
version = '0.0.1-SNAPSHOT'
ext['jooq.version'] = '3.21.6'

java {
    toolchain {
        languageVersion = JavaLanguageVersion.of(21)
    }
}

repositories {
    mavenCentral()
}

tasks.named('bootJar') {
    archiveFileName = 'app.jar'
}
```

루트에 `lombok.config`를 두어 fluent 접근자와 `@Setter` 차단을 고정합니다([코드 스타일과 네이밍](../../../backend-engineering/references/code-style/springboot.md)).

```properties
config.stopBubbling = true
lombok.accessors.fluent = true
lombok.addLombokGeneratedAnnotation = true
lombok.setter.flagUsage = error
```

## 2. 표준 의존성 추가

[표준 라이브러리](../../../backend-engineering/references/standard-libraries/springboot.md)에 맞춰 `build.gradle`에 의존성을 등록합니다.

```groovy
dependencies {
    implementation 'org.springframework.boot:spring-boot-starter-webmvc'
    implementation 'org.springframework.boot:spring-boot-starter-security'
    implementation 'org.springframework.boot:spring-boot-starter-validation'
    implementation 'org.springframework.boot:spring-boot-starter-jooq'
    implementation 'org.springframework.boot:spring-boot-starter-flyway'
    implementation 'org.springdoc:springdoc-openapi-starter-webmvc-api:3.0.0'

    runtimeOnly 'org.xerial:sqlite-jdbc' // 대상 DB에 맞춰 postgresql 등으로 교체

    compileOnly 'org.projectlombok:lombok'
    annotationProcessor 'org.projectlombok:lombok'

    jooqCodegen 'org.jooq:jooq-meta-extensions:3.21.6'

    testImplementation 'org.springframework.boot:spring-boot-starter-webmvc-test'
    testImplementation 'org.springframework.security:spring-security-test'
    testRuntimeOnly 'org.junit.platform:junit-platform-launcher'
    testCompileOnly 'org.projectlombok:lombok'
    testAnnotationProcessor 'org.projectlombok:lombok'
}
```

- `ext['jooq.version']`, `jooq-codegen-gradle` 플러그인 버전, `jooqCodegen` 의존성 버전은 항상 동일하게 맞춥니다.

## 3. 마이그레이션과 jOOQ 코드 생성 연결

DB를 띄우지 않고도 빌드 시점에 마이그레이션 SQL에서 타입 안전한 쿼리 코드를 생성합니다([데이터 접근](../../../backend-engineering/references/data-access/springboot.md)).

1. 초기 마이그레이션 파일 `src/main/resources/db/migration/V1__schema.sql`을 만듭니다.

```sql
CREATE TABLE app_meta (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
);
```

2. `build.gradle`에 `jooq` 코드 생성 블록과 `sourceSets` 연결을 추가합니다.

```groovy
jooq {
    configuration {
        generator {
            database {
                name = 'org.jooq.meta.extensions.ddl.DDLDatabase'
                properties {
                    property {
                        key = 'scripts'
                        value = 'src/main/resources/db/migration/*.sql'
                    }
                    property {
                        key = 'sort'
                        value = 'flyway'
                    }
                }
            }
            target {
                packageName = "${project.group}.server.jooq"
                directory = layout.buildDirectory.dir('generated-sources/jooq').get().asFile.path
            }
        }
    }
}

sourceSets {
    main {
        java {
            srcDir layout.buildDirectory.dir('generated-sources/jooq')
        }
    }
}

tasks.named('compileJava') {
    dependsOn tasks.named('jooqCodegen')
}
```

## 4. 코드 품질 도구 설정

Spotless · Checkstyle · SpotBugs를 `build.gradle`에 연결하고 `build/generated-sources/` 생성 코드는 제외합니다. 상세 규칙 파일 내용은 [코드 스타일과 네이밍](../../../backend-engineering/references/code-style/springboot.md)을 따릅니다.

```groovy
spotless {
    java {
        target 'src/**/*.java'
        palantirJavaFormat()
        removeUnusedImports()
        formatAnnotations()
    }
}

checkstyle {
    maxWarnings = 0
    configFile = file('config/checkstyle/checkstyle.xml')
    configProperties = ['suppressionFile': file('config/checkstyle/suppressions.xml').path]
}

tasks.withType(Checkstyle).configureEach {
    exclude '**/jooq/**'
}

spotbugs {
    excludeFilter = file('config/spotbugs/exclude.xml')
}
```

- `config/checkstyle/checkstyle.xml`, `config/checkstyle/suppressions.xml`, `config/spotbugs/exclude.xml`을 생성합니다.

## 5. 환경 설정 · 프로필 · OpenAPI 경로 분리

기본 설정(`application.properties`), 로컬 개발(`application-dev.properties`), 테스트(`application-test.properties`)를 분리합니다.

```properties
# src/main/resources/application.properties
spring.config.import=optional:file:./.env[.properties]
server.port=${SERVER_PORT:8080}

spring.datasource.url=${DB_URL:jdbc:sqlite:./data/app.db?journal_mode=WAL&synchronous=NORMAL&busy_timeout=5000&foreign_keys=true}
spring.flyway.enabled=true

springdoc.api-docs.path=/api/openapi
springdoc.paths-to-match=/api/v1/**
```

```properties
# src/main/resources/application-dev.properties
server.address=127.0.0.1
app.auth.cookie-secure=false
```

```properties
# src/test/resources/application-test.properties
spring.datasource.url=jdbc:sqlite::memory:
```

- 변경 가능한 환경변수 목록을 `.env.example`에 적고, 실제 `.env`, `data/`, `build/`는 `.gitignore`에 추가합니다.
- OpenAPI 스펙을 파일로 추출하는 `exportOpenApi` 태스크 구성은 [API 설계](../../../backend-engineering/references/api-design/springboot.md)를 참고합니다.

## 6. `shared/` · 첫 모듈 · 경계 테스트 작성

1. [디렉토리·패키지 구조](../../../backend-engineering/references/directory-structure/springboot.md)에 따라 진입점(`ServerApplication.java`)과 `shared/` 기본 패키지를 만듭니다.
   - `shared/config/` (`TimeConfig`의 `Clock` 빈, 기본 보안 체인)
   - `shared/error/` · `shared/web/` ([에러 처리](../../../backend-engineering/references/error-handling/springboot.md)의 `ErrorCode` · `GlobalExceptionHandler` · `TraceIdFilter`, 그리고 아래 헬스체크 컨트롤러)

```java
// src/main/java/com/example/server/shared/web/HealthController.java
package com.example.server.shared.web;

import java.time.Clock;
import java.time.Instant;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/health")
@RequiredArgsConstructor
public class HealthController {
    private final Clock clock;

    @GetMapping
    public HealthView health() {
        return new HealthView("ok", clock.instant());
    }

    public record HealthView(String status, Instant timestamp) {}
}
```

2. 첫 업무 컨텍스트 패키지(`<base-package>/<context>/` 아래 `application/`, `domain/`, `infrastructure/`)를 만들고, 컨텍스트 간 공개 계약(`*Facade`) 경계를 지킵니다.
3. `src/test/java/<base-package>/ArchitectureTest.java`를 추가해 `shared` 독립성·컨텍스트 캡슐화·`domain` 순수성을 단위 테스트로 검증합니다([디렉토리·패키지 구조](../../../backend-engineering/references/directory-structure/springboot.md)).
4. `build.gradle`에서 `@Tag("integration")` 테스트를 `integrationTest` 태스크로 분리해 `check`에 연결합니다.

```groovy
tasks.named('test') {
    useJUnitPlatform { excludeTags 'integration' }
}

tasks.register('integrationTest', Test) {
    testClassesDirs = sourceSets.test.output.classesDirs
    classpath = sourceSets.test.runtimeClasspath
    useJUnitPlatform { includeTags 'integration' }
    shouldRunAfter tasks.named('test')
}

tasks.named('check') {
    dependsOn tasks.named('integrationTest')
}
```

## 7. 스킬 설치와 `AGENTS.md` 연결

백엔드 단독 저장소라면 프로젝트 스코프에 스킬을 설치하고 [에이전트 컨텍스트 구성](../agent-context/index.md) 절차에 따라 `AGENTS.md`와 `CLAUDE.md`를 만듭니다.

```bash
npx skills add haekii-studio/agents --skill vibe lean-sdlc backend-engineering
```

## 8. 동작 확인

```bash
./gradlew spotlessCheck check
./gradlew bootRun --args='--spring.profiles.active=dev'
```

서버가 뜨면 아래 두 엔드포인트가 정상 응답하는지 확인합니다.

- `GET http://localhost:8080/api/v1/health` → `{"status":"ok", ...}`
- `GET http://localhost:8080/api/openapi` → OpenAPI JSON 명세
