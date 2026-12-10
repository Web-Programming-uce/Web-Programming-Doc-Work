# Backend hexagonal architecture (Core API)

- **Jira:** WP-108 · **Author:** Jostin Lemache (Architect, week 3)
- **Related decision:** [ADR-0003 Backend architecture](../decisions/ADR-0003-backend-architecture.md) (PROPOSED)
- **Master:** [Section 4.2 and A-10](../requirements/SkillCheck_Master_Specification.md)
- **Baseline:** `origin/develop` after PR #30 (WP-107)

State labels: `IMPLEMENTADO` = present on `develop` (path given) · `PLANIFICADO` = in the Master or a Jira task, not in the code yet · `PROPUESTO` = proposal that still needs team ratification.

## 1. Scope

The Core API (`apps/api/core`, Java 21 / Spring Boot) applies hexagonal architecture (ports and adapters) in the two modules that talk to replaceable infrastructure: `attempt` (recording lifecycle, audio storage) and `evaluation` (speech-to-text, clarity, scoring). Other packages (`challenge`, `user`, `billing`, `dashboard`, `instance`, `realtime`, `security`) keep a simpler layered structure (controller → service → repository). This is a deliberate KISS choice, not an omission.

## 2. Real package tree (`IMPLEMENTADO`)

Root: `apps/api/core/src/main/java/ec/edu/uce/skillcheck/core/`

```text
attempt/
├── domain/                       Attempt, AttemptStatus, AudioFormat,
│                                 AttemptAudioUploadedEvent, AttemptStatusChangedEvent
├── application/                  AttemptService, AudioRetentionJob, AudioUploadCommand,
│   │                             CreatedAttempt, AudioStorageException
│   └── port/out/                 AttemptPersistencePort, AudioStoragePort, ChallengeCatalogPort
└── adapter/
    ├── in/web/                   AttemptController + request/response DTOs
    └── out/
        ├── persistence/          AttemptPersistenceAdapter, AttemptJpaRepository,
        │                         AttemptSpecifications, ChallengeCatalogAdapter
        └── storage/              LocalAudioStorageAdapter
evaluation/
├── domain/                       ScoreCalculator, DurationScorer, FillerDetector, FillerScorer,
│                                 RankMapper, SpeechRank, ClarityResult, FillerResult
├── application/                  EvaluationService, TipSelector
│   └── port/out/                 SpeechToTextPort, ClarityEvaluatorPort, EvaluationRepository,
│                                 AttemptSnapshot, ScoreRecord
├── adapter/out/
│   ├── stt/                      FakeSpeechToTextAdapter
│   ├── clarity/                  RuleBasedClarityEvaluator
│   └── persistence/              JdbcEvaluationRepository
└── config/                       AsyncConfig (evaluationExecutor)
```

Observations:

- **No `application/port/in` package.** Controllers call the application services directly (`AttemptController` → `AttemptService`). Input ports can be added later if needed, for example if a second driving adapter such as a Week 4 GraphQL or gRPC module reuses the same use cases (`PROPUESTO`).
- `evaluation` has **no web adapter**. It is driven in-process by `AttemptAudioUploadedEvent` through `@EventListener` + `@Async("evaluationExecutor")` in `EvaluationService`.
- `evaluation` depends on `attempt.domain` (`AttemptStatus`, `AttemptAudioUploadedEvent`, `AttemptStatusChangedEvent`). The `realtime` package consumes `AttemptStatusChangedEvent`. This is an accepted shared-kernel coupling inside one deployable.

## 3. Dependency rule

**Rule:** the `domain` packages import neither Spring nor JPA. Only adapters know frameworks; the application layer knows ports.

**Verification command** (run on this branch from `apps/api/core/src/main/java/ec/edu/uce/skillcheck/core`):

```sh
grep -rnE "^import (org\.springframework|jakarta\.|org\.hibernate)" attempt/domain evaluation/domain
```

**Actual result:**

| Package | Framework imports found | Result |
| --- | --- | --- |
| `evaluation/domain` | none (only `java.*`) | Complies |
| `attempt/domain` | `Attempt.java` imports `jakarta.persistence.Column`, `Entity`, `EnumType`, `Enumerated`, `Id`, `Table` | Pragmatic deviation |

**Pragmatic deviation (suggestion for José, backend owner):** the attempt domain entity `attempt/domain/Attempt.java` is also the JPA entity (`@Entity`, `jakarta.persistence` annotations). This is a common trade-off that avoids a second class and the mapping code between them. The `evaluation` domain is framework-free. If the team wants strict hexagonal, a possible follow-up is to separate the domain model from a persistence entity in `adapter/out/persistence` (for example `AttemptJpaEntity` plus a mapper). This document does not change the code.

The application layer (`AttemptService`, `EvaluationService`) uses Spring annotations (`@Service`, `@Transactional`, `@EventListener`, `@Async`, `@Scheduled`) and Spring Data paging types. This is accepted for the application layer in this project and does not break the domain rule.

## 4. Ports and adapters

| Port (`application/port/out`) | Adapter on `develop` | State | Planned adapter |
| --- | --- | --- | --- |
| `AttemptPersistencePort` | `AttemptPersistenceAdapter` → `AttemptJpaRepository` (PostgreSQL) | `IMPLEMENTADO` | Same adapter against Supabase PostgreSQL (`PLANIFICADO`, Master §6) |
| `AudioStoragePort` | `LocalAudioStorageAdapter` (directory `/data/audio`, shared Compose volume `audio-data`) | `IMPLEMENTADO` | Private Supabase Storage bucket adapter (`PLANIFICADO`, Master §6) |
| `ChallengeCatalogPort` | `ChallengeCatalogAdapter` (reads active challenge language from PostgreSQL) | `IMPLEMENTADO` | Redis-cached catalog (`PLANIFICADO`, Master §4.4) |
| `SpeechToTextPort` | `FakeSpeechToTextAdapter` (fixed synthetic transcripts per language, method `fake`) | `IMPLEMENTADO` (synthetic) | Approved provider adapter, e.g. OpenAI `gpt-4o-mini-transcribe`, local Whisper as fallback (`PLANIFICADO`, Master §7.1; provider ticket to be confirmed) |
| `ClarityEvaluatorPort` | `RuleBasedClarityEvaluator` (deterministic rules) | `IMPLEMENTADO` | LLM adapter with evidence spans and versioned prompt (`PLANIFICADO`, Master §7.1) |
| `EvaluationRepository` | `JdbcEvaluationRepository` (JDBC, PostgreSQL `scores`) | `IMPLEMENTADO` | none planned |

Driving adapters: `AttemptController` (REST, `/api/v1/attempts`), the in-process event listener in `EvaluationService`, and `AudioRetentionJob` (hourly `@Scheduled`).

## 5. Hexagon diagram

```mermaid
flowchart LR
    subgraph IN["Driving adapters"]
        WEB["AttemptController<br/>REST /api/v1/attempts"]
        EVT["AttemptAudioUploadedEvent<br/>@EventListener + @Async"]
        JOB["AudioRetentionJob<br/>@Scheduled"]
    end
    subgraph APP["Application"]
        AS["AttemptService"]
        ES["EvaluationService"]
    end
    subgraph DOM["Domain"]
        D1["Attempt, AttemptStatus, AudioFormat"]
        D2["ScoreCalculator, FillerDetector, RankMapper"]
    end
    subgraph PORTS["Output ports"]
        P1["AttemptPersistencePort"]
        P2["AudioStoragePort"]
        P3["ChallengeCatalogPort"]
        P4["SpeechToTextPort"]
        P5["ClarityEvaluatorPort"]
        P6["EvaluationRepository"]
    end
    subgraph OUT["Driven adapters"]
        A1["AttemptPersistenceAdapter<br/>PostgreSQL"]
        A2["LocalAudioStorageAdapter<br/>/data/audio"]
        A3["ChallengeCatalogAdapter"]
        A4["FakeSpeechToTextAdapter"]
        A5["RuleBasedClarityEvaluator"]
        A6["JdbcEvaluationRepository"]
    end
    WEB --> AS
    JOB --> AS
    EVT --> ES
    AS --> D1
    ES --> D2
    AS --> P1 & P2 & P3
    ES --> P4 & P5 & P6
    P1 -.-> A1
    P2 -.-> A2
    P3 -.-> A3
    P4 -.-> A4
    P5 -.-> A5
    P6 -.-> A6
```

Dashed arrows mean "implemented by". All nodes in this diagram are `IMPLEMENTADO`.

## 6. How each layer is tested

Root: `apps/api/core/src/test/java/ec/edu/uce/skillcheck/core/`

| Layer | Technique | Real test classes |
| --- | --- | --- |
| Domain | Plain JUnit, no Spring context | `evaluation/domain/ScoreCalculatorTest`, `DurationScorerTest`, `FillerDetectorTest`, `FillerScorerTest`, `RankMapperTest`; `attempt/domain/AudioFormatTest` |
| Application | JUnit + Mockito mocks of the output ports and `ApplicationEventPublisher` | `attempt/application/AttemptServiceTest`, `AudioRetentionJobTest`; `evaluation/application/EvaluationServiceTest`, `TipSelectorTest` |
| Driven adapters | Adapter-level tests | `attempt/adapter/out/storage/LocalAudioStorageAdapterTest`; `evaluation/adapter/out/stt/FakeSpeechToTextAdapterTest`; `evaluation/adapter/out/clarity/RuleBasedClarityEvaluatorTest` |
| Wiring | Spring context checks | `evaluation/config/AsyncConfigTest`, `EvaluationWiringTest` |
| Driving web adapter | Spring web tests with security | `attempt/adapter/in/web/AttemptControllerTest`; `security/SecurityConfigTest` |
| Contract | OpenAPI checks | `config/OpenApiContractTest` |
| Deployed topology | Docker Compose smoke scripts | `tests/smoke/compose_ci.sh`, `smoke_gateway.py`, `smoke_edge.py`, `smoke_keycloak.py`, `smoke_datastores.py` |

Note: the service tests use Mockito mocks, not hand-written fake ports. `FakeSpeechToTextAdapter` is a production adapter for the synthetic demo, not a test double. This document lists the test sources; it does not claim a new test execution.

## 7. Known limitations

- Pragmatic deviation: `attempt/domain/Attempt.java` is also the JPA entity (Section 3).
- Controllers call the application services directly; input ports can be added later if needed (Section 2).
- Status events are process-local; see [audio-flow.md](audio-flow.md#5-two-replica-websocket-limitation).
- Persistence adapter for `evaluation` uses JDBC while `attempt` uses Spring Data JPA. Both target the same PostgreSQL schema (`apps/api/core/src/main/resources/db/migration`).
