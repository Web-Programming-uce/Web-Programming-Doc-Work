# C4 context and container views

- **Jira:** WP-108 · **Author:** Jostin Lemache (Architect, week 3)
- **Related decisions:** [ADR-0004](../decisions/ADR-0004-client-architecture.md), [ADR-0005](../decisions/ADR-0005-identity-and-security.md), [ADR-0006](../decisions/ADR-0006-data-and-ai.md), [ADR-0007](../decisions/ADR-0007-networking.md) (all PROPOSED)
- **Master:** [Section 4.1 C4-oriented view](../requirements/SkillCheck_Master_Specification.md)
- **Baseline:** `origin/develop` after PR #30 (WP-107). Historical Sprint 1 views: [WP-20](../sprint-1/WP-20_System_Architecture_and_Flow_Diagrams.md).

State labels: `IMPLEMENTADO` = present on `develop` (path given) · `PLANIFICADO` = in the Master or a Jira task, not in the code yet · `PROPUESTO` = proposal that still needs team ratification. `IMPLEMENTADO` means source or configuration exists; it does not mean QA or production acceptance. The diagrams use Mermaid flowcharts with C4 naming, because they render reliably on GitHub.

## 1. C4 Level 1 — System context

```mermaid
flowchart TB
    L["Learner<br/>student or job seeker<br/>Web, Android, Windows"]
    A["Administrator<br/>challenge and content management"]
    SC["SkillCheck<br/>oral challenge practice and scoring"]
    KC["Keycloak<br/>OIDC identity authority<br/>IMPLEMENTADO (DEV)"]
    G["Google Identity<br/>OIDC broker in Keycloak<br/>PLANIFICADO"]
    ST["Stripe test mode<br/>checkout and webhooks<br/>PLANIFICADO"]
    AI["STT and LLM provider<br/>PLANIFICADO (fake adapters today)"]
    N8["n8n<br/>weekly practice reminders<br/>PLANIFICADO"]
    CF["Cloudflare edge<br/>DNS, TLS, WAF<br/>PLANIFICADO"]
    AWS["AWS hosting<br/>ALB + EC2 target<br/>PLANIFICADO"]

    L -->|"records 60 to 90 s answers, reads scores"| SC
    A -->|"manages challenges"| SC
    L -->|"signs in"| KC
    SC -->|"validates JWT"| KC
    KC -.->|"federated login"| G
    ST -.->|"signed billing webhook"| SC
    SC -.->|"transcription and clarity"| AI
    SC -.->|"signed events"| N8
    CF -.-> SC
    SC -.->|"runs on"| AWS
```

Solid lines exist on `develop` in local Docker Compose. Dashed lines are planned.

## 2. C4 Level 2 — Containers

```mermaid
flowchart TB
    subgraph CL["Clients"]
        W["Web SPA<br/>Vite React TS<br/>IMPLEMENTADO (catalog only)"]
        M["Android app<br/>Capacitor<br/>IMPLEMENTADO (shell)"]
        D["Windows app<br/>Tauri<br/>IMPLEMENTADO (shell)"]
        S["Public site<br/>Astro<br/>PLANIFICADO"]
    end
    CF["Cloudflare + AWS ALB<br/>PLANIFICADO"]
    NW["Nginx web ingress<br/>static SPA + /api/v1 + /ws<br/>IMPLEMENTADO"]
    GW["Spring Cloud Gateway<br/>CORS, request id, rate limit<br/>IMPLEMENTADO"]
    LB["Nginx load balancer<br/>round robin + retry<br/>IMPLEMENTADO"]
    CA["Core A<br/>Spring Boot<br/>IMPLEMENTADO"]
    CB["Core B<br/>Spring Boot<br/>IMPLEMENTADO"]
    PG[("PostgreSQL 16<br/>IMPLEMENTADO")]
    VOL[("Shared volume /data/audio<br/>IMPLEMENTADO")]
    KC["Keycloak 26 + own PostgreSQL<br/>IMPLEMENTADO (DEV overlay)"]
    RD[("Redis 7<br/>IMPLEMENTADO (DEV overlay)<br/>gateway rate limit only")]
    MG[("MongoDB 7<br/>IMPLEMENTADO (DEV overlay)<br/>no Core consumer yet")]
    QD[("Qdrant<br/>IMPLEMENTADO (DEV overlay)<br/>no Core consumer yet")]
    BI["Grafana / BI<br/>PLANIFICADO (WP-109)"]
    EXT["Stripe test, STT/LLM, n8n<br/>PLANIFICADO"]

    W & M & D -->|"HTTPS REST + WebSocket"| NW
    S -.-> CF
    CF -.-> NW
    NW --> GW
    GW --> LB
    GW --> RD
    LB --> CA & CB
    CA & CB --> PG
    CA & CB --> VOL
    CA & CB -->|"JWKS"| KC
    W & M & D -.->|"OIDC PKCE login (client integration pending)"| KC
    CA & CB -.-> MG & QD
    BI -.-> PG
    EXT -.->|"signed webhook POST /api/v1/webhooks/billing"| NW
```

## 3. Container inventory

| Container | Technology | State | Evidence path / Jira |
| --- | --- | --- | --- |
| Web SPA | Vite, React, TypeScript; CSR | `IMPLEMENTADO` (challenge catalog only). Auth, capture, results and admin screens `PLANIFICADO` | `apps/web/src/challenges/`; WP-99…WP-103 |
| Android app | Capacitor shell, `RECORD_AUDIO` permission | `IMPLEMENTADO` (shell + microphone permission evidence) | `apps/mobile/`; [native-mic-test.md](../sprint-3/native-mic-test.md); WP-107, PR #30 |
| Windows app | Tauri 2 shell, WebView2 | `IMPLEMENTADO` (shell + microphone/WebSocket CSP) | `apps/desktop/src-tauri/tauri.conf.json`; WP-107, PR #30 |
| Public site | Astro | `PLANIFICADO` (README only) | `apps/site/README.md` |
| Microfrontends | Module Federation | `PROPUESTO` (Master A-03 requires ratification) | Master §4.2, §5 |
| Nginx web ingress | `nginx:1.28-alpine`, security headers, 12 MB body limit | `IMPLEMENTADO` | `infra/nginx/web.conf`, service `web` in `infra/compose.yaml`; WP-105, PR #29 |
| API gateway | Spring Cloud Gateway (WebFlux) | `IMPLEMENTADO` | `apps/api/gateway/`; routes `/api/v1/**`, `/ws/**`; WP-105, PR #29 |
| Load balancer (local) | `nginx:1.28-alpine` round robin, `proxy_next_upstream` | `IMPLEMENTADO` | `infra/nginx/load-balancer.conf`; WP-105 |
| Load balancer (cloud) | AWS Application Load Balancer | `PLANIFICADO` | Master §4.3, §8.4, A-08 |
| Compute (cloud) | AWS EC2 | `PLANIFICADO` as target; Sprint 2 QA host is recorded in the Master, not verified by this task | Master §13.1; `infra/README.md` |
| Edge | Cloudflare | `PLANIFICADO` | Master §8.1, A-16 |
| Core A / Core B | Java 21, Spring Boot, same image, `INSTANCE_ID` | `IMPLEMENTADO` | `apps/api/core/`; services `core-a`, `core-b` in `infra/compose.yaml` |
| PostgreSQL | `postgres:16-alpine`, Flyway V1–V7 | `IMPLEMENTADO` (local); Supabase `PLANIFICADO` | `infra/compose.yaml`; `apps/api/core/src/main/resources/db/migration/` |
| Shared audio volume | Docker volume `audio-data` at `/data/audio` | `IMPLEMENTADO` (local); private object storage `PLANIFICADO` | `infra/compose.yaml`; `LocalAudioStorageAdapter` |
| Keycloak | Keycloak 26.8, realm `skillcheck`, own `keycloak-db` | `IMPLEMENTADO` (DEV Compose overlay) | `infra/compose.identity.yaml`, `infra/keycloak/realm-skillcheck.json`; WP-104, PR #27 |
| Redis | `redis:7.4` with password | `IMPLEMENTADO` (DEV overlay). Used by gateway rate limiting only; Core cache `PLANIFICADO` | `infra/compose.datastores.yaml`; WP-106, PR #28 |
| MongoDB | `mongo:7.0` with init script | `IMPLEMENTADO` (DEV overlay); Core usage `PLANIFICADO` | `infra/compose.datastores.yaml`, `infra/datastores/mongo-init.js`; WP-106 |
| Qdrant | `qdrant/qdrant:v1.20` with ACL payload indexes | `IMPLEMENTADO` (DEV overlay); Core usage `PLANIFICADO` | `infra/datastores/qdrant-init.sh`; WP-106 |
| WebSocket channel | `/ws/attempts`, first-message JWT auth | `IMPLEMENTADO` (Core, gateway and both Nginx locations); cross-replica fan-out `PLANIFICADO` | `core/realtime/`; `GatewayWebSocketTest`; `apps/api/core/README.md` |
| Billing webhook | `POST /api/v1/webhooks/billing`, HMAC `X-SkillCheck-Signature`, event-id dedup | `IMPLEMENTADO` (test events); native Stripe adapter and Checkout start `PLANIFICADO` | `core/billing/`; Master §13.2 S3-07 |
| Grafana / BI | to be confirmed | `PLANIFICADO` (`infra/bi/` absent on `develop`) | WP-109 (Denis) |
| n8n | n8n | `PLANIFICADO` | Master §7.3 |
| STT / LLM provider | provider adapters behind ports | `PLANIFICADO`; fake/rule adapters `IMPLEMENTADO` | [backend-hexagonal.md](backend-hexagonal.md#4-ports-and-adapters) |

## 4. Networks (least privilege, local Compose)

| Network | Members | Purpose |
| --- | --- | --- |
| `ingress` | `web`, `gateway`, `keycloak` | Only network with published ports (bound to `127.0.0.1` by default) |
| `backplane` (internal) | `gateway`, `load-balancer`, `core-a`, `core-b` | Gateway → balancer → Core |
| `data` (internal) | `postgres`, `core-a`, `core-b`, `redis`, `mongo`, `qdrant` | Application data stores |
| `cache` (internal) | `redis`, `gateway` | The gateway reaches Redis and no other store |
| `identity` (internal) | `keycloak`, `keycloak-db`, `core-a`, `core-b` | JWKS retrieval and Keycloak's own database |

Sources: `infra/compose.yaml`, `infra/compose.identity.yaml`, `infra/compose.datastores.yaml`.
