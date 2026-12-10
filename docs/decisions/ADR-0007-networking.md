# ADR-0007 — Networking

- **Status:** PROPOSED — awaiting architecture reviewers' ratification
- **Date:** 2026-12-09
- **Decision owner:** Architecture reviewers (Master approval register, Section 10.1)
- **Author:** Jostin Lemache (Architect, week 3)
- **Jira:** WP-108
- **Master:** https://uce-group-webprogramming.atlassian.net/wiki/spaces/WPS/pages/295265 · [repository copy](../requirements/SkillCheck_Master_Specification.md) (R12, R13, R14, R17, A-08, A-09, Sections 4.3 and 8.4)
- **Detail:** [C4 containers](../architecture/c4-containers.md), [Audio flow](../architecture/audio-flow.md)

## Context

R12 requires an API gateway, R13 a load balancer and R14 at least three communication methods. The university reference also asks for individual evidence of REST, WebSocket, Webhook, GraphQL, gRPC and SOAP. The team must show this locally with Docker Compose before any funded cloud deployment.

## Decision

1. **Traffic path:** Nginx web ingress (static SPA, security headers, 12 MB body limit) → **Spring Cloud Gateway** (routing, CORS, request id, rate limit) → **Nginx load balancer** (round robin, retry on error/timeout/502–504) → **two Core replicas** (`core-a`, `core-b`).
2. **Cloud target:** AWS Application Load Balancer in front of replicas in separate availability zones (`PLANIFICADO`, budget-gated).
3. **Core communication methods:** REST/HTTPS (`/api/v1/**`), WebSocket (`/ws/attempts`) and a signed webhook (`POST /api/v1/webhooks/billing`, test mode).
4. **GraphQL, gRPC and SOAP** are delivered as **independent runnable modules** in Week 4 (`PLANIFICADO`), each with its own contract and run instructions, without changing the core product path.
5. **Two-replica WebSocket limitation (accepted for Sprint 3):** status events are in-memory, so only the replica that processed the attempt can push the frame; clients poll `GET /api/v1/attempts/{id}` as fallback. A shared pub/sub channel is a follow-up.

## Alternatives considered

- **Gateway only, no separate load balancer:** fewer hops, but R13 would not be shown independently.
- **Nginx only, no Spring gateway:** simpler, but R12 names an API gateway and the Master selects Spring Cloud Gateway (A-08).
- **Sticky sessions for WebSocket:** hides the limitation for one socket but not for events from a different replica; still needs a shared channel.
- **GraphQL or gRPC inside Core:** would change the product contract and add risk for an academic demonstration.

## Consequences

- **Positive:** each R12/R13 component is visible and testable; the same topology maps to AWS ALB later; Core stays stateless except for the shared audio volume.
- **Negative:** three proxy hops add latency and configuration; WebSocket delivery is not guaranteed across replicas; local Compose does not prove high availability (R17).

## Evidence on `develop`

- `infra/nginx/web.conf`, `infra/nginx/load-balancer.conf`, `infra/compose.yaml` — WP-105, PR #29
- `apps/api/gateway/src/main/resources/application.yml` (routes `skillcheck-api`, `skillcheck-ws`); tests `GatewayRoutingTest`, `GatewayWebSocketTest`
- `tests/smoke/smoke_gateway.py`, `tests/smoke/smoke_edge.py`, `tests/smoke/compose_ci.sh`
- `apps/api/core/.../realtime/` and `apps/api/core/README.md` "Two-replica limitation" — WP-98
- `apps/api/core/.../billing/` (HMAC signature, event-id deduplication) — WP-98
- Not present: AWS ALB configuration, Cloudflare, GraphQL/gRPC/SOAP modules, cross-replica event channel

## Open questions

- Shared fan-out for WebSocket events (Redis pub/sub or other; Master §13.2 S3-13).
- Week 4 owners and submission format for GraphQL, gRPC and SOAP (pending confirmation).
- Funding and approval for AWS ALB (Master §9 budget gate).
