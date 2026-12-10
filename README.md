# SkillCheck

## Project overview

SkillCheck is a Universidad Central del Ecuador project for practicing oral communication. It is designed for students preparing presentations and job seekers preparing interviews. Sprint 2 provides the foundation for delivering the same challenge catalog across web, Android and Windows.

## Problem statement

Learners need repeatable speaking exercises with a consistent time limit and clear instructions. SkillCheck starts with a shared catalog of synthetic Spanish challenges and a backend that can serve it through multiple client platforms.

## Objectives

**General objective:** Provide a consistent platform for oral communication practice.

**Specific objectives**

- Deliver a persistent catalog of 60–90 second challenges through a documented REST API.
- Reuse one React and TypeScript client across web, Android and desktop.
- Verify request routing, replica identity and PostgreSQL persistence with repeatable integration checks.
- Carry reviewed changes through DEV, QA and instructor-approved production release gates.

## Scope and delivery status

| Area | Status in the integration branch |
| --- | --- |
| Java backend | Core catalog, replica identity, PostgreSQL schema and Flyway seed data are implemented. |
| Service topology | Reactive Spring Cloud Gateway, Nginx round-robin, two core containers and persistent PostgreSQL are defined in Compose. |
| Web | The shared React app displays the Spanish catalog through Gateway. The demo launcher builds the Nginx web image and checks its same-origin API. |
| Android | The Capacitor project consumes the shared React build. APK and device connectivity evidence is collected per candidate. |
| Windows | The Tauri wrapper builds and packages the shared React app. Executable and connectivity evidence is collected per candidate. |
| Release | CI and reviewed Docker Hub publication workflows are versioned. Registry publication, EC2 deployment and QA approval require their own evidence. |

The [Master Specification](docs/requirements/SkillCheck_Master_Specification.md) retains R01–R26 and tracks the optional SSR/SSG/ISR/CSR item separately. Sprint 2 demonstrates the catalog and delivery foundation. Recording, scoring, identity, payments, AI, RAG and the full datastore architecture remain future work.

## Quick start

```sh
git clone https://github.com/Web-Programming-uce/Web-Programming-Doc-Work.git
cd Web-Programming-Doc-Work
node scripts/demo.mjs start
```

The launcher uses the isolated Compose project `skillcheck-dev`. It builds the gateway and a single core image used by both replicas, waits for service health, then checks three catalog records and both replica identities. When the React package and Dockerfile are present, it also builds web and verifies its same-origin API.

| Command | Purpose |
| --- | --- |
| `node scripts/demo.mjs start` | Start and verify the available local stack. |
| `node scripts/demo.mjs backend` | Explicitly start and verify the backend services. |
| `node scripts/demo.mjs check` | Recheck the gateway and any running web service in a complete web checkout. |
| `node scripts/demo.mjs status` | List the demo containers and their health. |
| `node scripts/demo.mjs logs` | Show recent demo logs. |
| `node scripts/demo.mjs stop` | Stop the demo containers and retain PostgreSQL data. |

Gateway catalog: `http://127.0.0.1:8081/api/v1/challenges`. Gateway health: `http://127.0.0.1:8081/actuator/health`. Web, when available: `http://127.0.0.1:8080`. Each command also has a root alias such as `pnpm demo:start`.

## Prerequisites and troubleshooting

- The direct launcher needs Git, Node.js 22–24, Python 3.10+, a running Docker Engine and Compose 2.24.4+. Host pnpm and Java dependencies are unnecessary for the Docker demo.
- The launcher checks the Windows Docker Desktop path if Docker is absent from `PATH`. Set `SKILLCHECK_PYTHON` to an installed Python executable if discovery fails.
- If Docker is unavailable, use a working Docker host or the hosted CI evidence. If either loopback port is occupied, stop the conflicting process before starting the demo. Use `status` and `logs` if startup times out.
- Native or source builds also require pnpm 12.25.1 and their respective toolchains. Android uses Java 21 and SDK 36. Windows uses the stable Rust MSVC toolchain, C++ Build Tools, Windows SDK and WebView2.

## Repository structure

| Path | Responsibility |
| --- | --- |
| `apps/api/` | Maven parent with Core and Gateway modules |
| `apps/web/` | Shared React/Vite client integration point |
| `apps/mobile/`, `apps/desktop/` | Capacitor Android and Tauri Windows wrappers |
| `apps/site/`, `packages/` | Reserved site and shared package areas |
| `infra/` | Compose, Nginx, digest-based deployment and EC2 instructions |
| `scripts/`, `tests/smoke/` | Demo launcher, repository checks and integration tests |
| `.github/workflows/`, `docs/` | CI, publication, requirements, decisions and evidence |

## Technology stack

| Technology | Role |
| --- | --- |
| Java 21, Spring Boot 3.5.16, Maven | Typed service implementation, dependency injection and a reproducible build for Core and Gateway |
| Spring Data JPA, PostgreSQL and Flyway | Repository abstraction, durable relational catalog and versioned migrations |
| Spring Cloud Gateway WebFlux | Reactive API routing, CORS and health checks |
| Nginx, Docker and Compose | Same-origin proxy, round-robin distribution and repeatable service topology |
| React, TypeScript and Vite | One planned shared client build with typed API integration and reusable components |
| Capacitor and Tauri 2 | Native wrappers for the shared web build using platform WebViews |
| Node.js, pnpm, Python and GitHub Actions | Local tooling, frozen workspace dependencies, portable smoke checks and CI |

## Architecture and runtime behavior

```mermaid
flowchart LR
  Clients["Web / Android / Windows clients"] --> Ingress["Web ingress / Nginx reverse proxy"]
  Ingress --> Gateway["Spring Cloud Gateway"]
  Gateway --> LB["Nginx round-robin"]
  LB --> A["Core replica core-a"]
  LB --> B["Core replica core-b"]
  A --> DB[("PostgreSQL")]
  B --> DB
```

The DEV launcher exposes Gateway directly on loopback port 8081. The web ingress on port 8080 is conditional on the shared app. In QA and PROD, approved HTTPS ingress leads to the web reverse proxy and keeps Gateway, Nginx load balancing, Core and PostgreSQL private. Both core containers run the same image. They are two instances of one service. A single EC2 host demonstrates replica balancing and recovery within that host. Production-grade high availability remains a separate milestone.

```mermaid
sequenceDiagram
  participant Client
  participant Web as Web reverse proxy
  participant Gateway
  participant Nginx as Load balancer
  participant Core
  participant DB as PostgreSQL
  Client->>Web: GET /api/v1/challenges
  Web->>Gateway: Forward the same path
  Gateway->>Nginx: Route /api/v1/**
  Nginx->>Core: Select the next healthy replica
  Core->>DB: Read the catalog through the repository
  DB-->>Core: Persisted challenge rows
  Core-->>Client: JSON response through Nginx, Gateway and web ingress
```

## Architectural styles

- **Distributed client-server:** Browsers and native WebViews call REST services over HTTP(S).
- **Service-oriented decomposition:** Gateway handles edge routing and Core owns catalog behavior and persistence.
- **Layered backend:** Core separates Controller, Service and Repository responsibilities. Gateway uses WebFlux and reactive I/O.
- **Shared client build:** Capacitor and Tauri are configured to consume `apps/web/dist`. Shared release packaging awaits the React integration.
- **Planned:** Hexagonal Architecture, MVVM and microfrontend federation remain design targets.

## Design patterns

| Pattern | Application |
| --- | --- |
| API Gateway | Spring Cloud Gateway routes `/api/v1/**` and applies an exact-origin allowlist. |
| Repository | `ChallengeRepository` provides catalog data access through Spring Data JPA. |
| DTO | `ChallengeResponse` and `InstanceResponse` define the JSON contracts. |
| Dependency Injection | Spring supplies repository and service dependencies through constructors. |
| Reverse Proxy | Web Nginx keeps API requests on the same origin and forwards their paths to Gateway. |
| Round-robin Load Balancer | Nginx distributes requests across `core-a` and `core-b`. |

## Programming paradigms

Java domain and service classes use object-oriented programming. Gateway uses reactive WebFlux. Compose YAML, Spring configuration and database migrations describe desired behavior declaratively. React's component-based model is the shared frontend approach, with application integration and UI evidence still pending.

## Design principles

- **Single responsibility and cohesion:** Routing, catalog logic and persistence live in their own modules and layers.
- **Dependency inversion:** The service uses the Spring Data repository interface. Spring manages its implementation.
- **DRY:** Both replicas use a single core image, and the two native wrappers target one frontend build.
- **KISS:** The launcher delegates builds and lifecycle management to Compose and reuses one gateway smoke suite.
- **Low coupling:** Clients consume DTOs over REST, independent of JPA entities and database details.

## API contracts

| Method | Path | Response |
| --- | --- | --- |
| GET | `/api/v1/challenges` | Exactly three seeded Spanish challenges, each with string `id`, `title`, `description`, `language: "ES"` and integer `durationSeconds` in 60–90. |
| GET | `/api/v1/instance` | `{"instanceId":"core-a"}` or `{"instanceId":"core-b"}` in Compose, from the actual process environment. |
| GET | `/actuator/health` | Gateway health status, with details withheld. |

Core reads the catalog from PostgreSQL. Flyway creates the schema and seeds the catalog, and Hibernate validates the schema.

## Web, Android and Windows execution

- **Web:** Run `node scripts/demo.mjs start` to build and serve the catalog on port 8080. Browser API calls use relative `/api/v1/**` paths through the same-origin proxy. See the [web README](apps/web/README.md) for Vite development.
- **Android:** Build web with the approved `VITE_API_BASE_URL`, run `pnpm --dir apps/mobile exec cap sync android`, then assemble with the wrapper in `apps/mobile/android`. See the [Android README](apps/mobile/README.md).
- **Windows:** Run `pnpm --filter @skillcheck/desktop build:exe` after a frozen workspace install. QA and PROD packaging require the approved HTTPS API origin through `SKILLCHECK_ENV` and `VITE_API_BASE_URL`. See the [desktop README](apps/desktop/README.md).

## DEV, QA and PROD

| Environment | Branch | Gate |
| --- | --- | --- |
| DEV | `develop` | Peer-reviewed issue PR and applicable CI. Local Compose uses synthetic data and loopback ports. |
| QA | `qa` | Reviewed promotion from DEV, verified artifacts and tests on authorized AWS Academy EC2 ingress. |
| PROD | `main` | Reviewed release from QA after documented acceptance and explicit instructor approval. |

Issue branches target `develop`. Follow the [Git workflow](docs/workflow/GIT_WORKFLOW.md).

## CI/CD and Docker Hub

GitHub Actions runs repository and frozen workspace checks, Maven tests, the Windows build, conditional React and Android jobs, and real Compose smoke on Linux. Missing P0 modules block promotion. The separate [QA image workflow](.github/workflows/publish-images.yml) verifies the reviewed QA commit and exact-SHA CI before publishing SHA-tagged web, core and gateway images and an immutable digest manifest.

## AWS Academy EC2 deployment

Use the [infrastructure runbook](infra/README.md) for approved EC2 architecture, registry login, digest configuration and isolated Compose project names, database settings and volumes. Expose only the authorized TLS ingress. Record the candidate SHA, exact digests, external endpoint and smoke output after deployment.

## Testing and validation

```sh
pnpm install --frozen-lockfile
pnpm check
python3 -m unittest discover -s tests/smoke
mvn -B -f apps/api/pom.xml verify
node scripts/demo.mjs check
```

The demo smoke requires three catalog records and both real identities over ten requests. Hosted Compose also checks Flyway migrations and data persistence across a PostgreSQL container replacement. Device tests and EC2 QA evidence are recorded separately. See the [QA runbook](docs/workflow/QA_RUNBOOK.md) and [product acceptance checklist](docs/sprint-2/product-acceptance.md).

## Security considerations

DEV binds ports to loopback. Cloud configurations keep internal services and the database off public ports. Gateway CORS allows exact origins, native clients prefer HTTPS, and Android's emulator HTTP exception requires explicit debug opt-in. Use synthetic demo data and environment-scoped credentials. Authentication, authorization and wider OWASP acceptance remain open requirements.

## Team responsibilities and traceability

| Owner | Responsibility |
| --- | --- |
| Darwin Toapanta | WP-90 workspace, Windows, CI and integration |
| Jordan Sanchez Velarde | WP-89 Android |
| Dennis Bermeo | WP-91 Gateway, Nginx, Compose and EC2 |
| Jostin Lemache | WP-92 Core, Maven and PostgreSQL |
| José Cuadro | WP-93 shared React and web |

Track work and review evidence in [Jira](https://uce-group-webprogramming.atlassian.net/browse/WP-90), the [Confluence Master](https://uce-group-webprogramming.atlassian.net/wiki/spaces/WPS/pages/295265) and the [Sprint 2 guide](https://uce-group-webprogramming.atlassian.net/wiki/spaces/WPS/pages/1015828). SDD means **Spec-Driven Development**. ODD means **Organic Driven Development**.

## Known limitations and roadmap

For the Sprint 3 candidate, see the [QA integration runbook](docs/workflow/SPRINT3_QA_INTEGRATION.md) for OIDC environment inputs, PostgreSQL upgrade controls and separate mocked and real-stack evidence.

Verify the integrated Docker build, Android APK and Windows executable against the approved gateway, then publish and deploy the reviewed QA candidate. Production acceptance, multi-host availability and the remaining R01–R26 capabilities need separate implementation and evidence.
