# ADR-0003 — Backend architecture

- **Status:** PROPOSED — awaiting technical team ratification
- **Date:** 2026-12-09
- **Decision owner:** Technical team (Master approval register, Section 10.1)
- **Author:** Jostin Lemache (Architect, week 3)
- **Jira:** WP-108
- **Master:** https://uce-group-webprogramming.atlassian.net/wiki/spaces/WPS/pages/295265 · [repository copy](../requirements/SkillCheck_Master_Specification.md) (R02, R10, R15, A-01, A-10, Section 4.2)
- **Detail:** [Backend hexagonal architecture](../architecture/backend-hexagonal.md)

## Context

R02 requires a Java Spring Boot backend and R15 requires at least two architectures. The Core API must replace infrastructure that is still temporary: local audio storage, a synthetic speech-to-text adapter and a rule-based clarity evaluator will be replaced by cloud storage and AI providers. The team has five contributors and a USD 0 budget, so the code must be easy to test without paid services.

## Decision

1. The backend is **Java 21 + Spring Boot + Maven** (multi-module `apps/api`: `core`, `gateway`). Node.js is build tooling only.
2. The modules that depend on replaceable infrastructure use **hexagonal architecture** (ports and adapters): `attempt` and `evaluation`, with `domain`, `application`, `application/port/out`, `adapter/in/web` and `adapter/out/*` packages.
3. Simpler CRUD modules (`challenge`, `user`, `billing`, `dashboard`) keep a layered controller → service → repository structure (KISS, YAGNI).
4. **Dependency rule:** domain packages must not import Spring or JPA. Adapters own framework code.
5. Spring Web MVC controllers are the HTTP driving adapters; this complements, and does not replace, the hexagonal style (Master §4.2). The second R15 architecture is MVVM on the frontend (ADR-0004).

## Alternatives considered

- **Layered architecture everywhere:** simpler, but AI and storage vendors would leak into services, and replacing the fake adapters would touch business code.
- **Node.js backend:** rejected by the Master (R02, A-01). Node.js stays build tooling.
- **Hexagonal in every module:** more interfaces and mappers for modules that are plain CRUD; rejected as over-engineering.
- **Separate microservices per module:** more deployables and network hops without a team or budget to operate them.

## Consequences

- **Positive:** AI and storage providers can be swapped by adding an adapter; domain logic (scoring 30/40/30, filler detection, rank) is tested without Spring; the code shows SOLID (dependency inversion), low coupling and KISS for R10.
- **Negative:** two styles coexist in one codebase; more packages and interfaces; the rule must be checked in review because no automated architecture test (for example ArchUnit) exists yet.
- **Pragmatic deviation:** the attempt domain entity `attempt/domain/Attempt.java` is also the JPA entity (`jakarta.persistence` annotations). This is a common trade-off that reduces mapping code. The `evaluation` domain is framework-free. If the team wants strict hexagonal, a possible follow-up is to separate the domain model from a persistence entity in `adapter/out/persistence`; this is a suggestion for the backend owner, not part of this ADR.
- **Input ports:** controllers call the application services directly; input ports (`application/port/in`) can be added later if needed.

## Evidence on `develop`

- `apps/api/core/src/main/java/ec/edu/uce/skillcheck/core/attempt/` and `.../evaluation/` (WP-96, WP-97)
- Ports: `AttemptPersistencePort`, `AudioStoragePort`, `ChallengeCatalogPort`, `SpeechToTextPort`, `ClarityEvaluatorPort`, `EvaluationRepository`
- Adapters: `AttemptPersistenceAdapter`, `LocalAudioStorageAdapter`, `ChallengeCatalogAdapter`, `FakeSpeechToTextAdapter`, `RuleBasedClarityEvaluator`, `JdbcEvaluationRepository`
- Tests: `evaluation/domain/*Test`, `AttemptServiceTest`, `EvaluationServiceTest` (ports mocked), `AttemptControllerTest`
- Gateway module: `apps/api/gateway/` (WP-105, PR #29)

## Open questions

- Should `Attempt` be split into a plain domain class and a JPA entity in the adapter? (Backend owner.)
- Add an ArchUnit test to enforce the dependency rule in CI? (To be confirmed.)
- Are input-port interfaces needed before the Week 4 GraphQL/gRPC/SOAP modules reuse use cases? (To be confirmed.)
