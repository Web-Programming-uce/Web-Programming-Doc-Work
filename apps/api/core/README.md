# SkillCheck Core API (`apps/api/core`)

Spring Boot 3.5 service (Java 21, Maven) for the Sprint 2 demo (Jira WP-92). It exposes the
challenge catalog stored in PostgreSQL and the identity of the running replica.

Layers: `Controller -> Service -> Repository (Spring Data JPA)`, package `ec.edu.uce.skillcheck.core`.

## Endpoints

Contract: Sprint 2 `openapi.json` (kit).

| Method | Path | Response |
| --- | --- | --- |
| GET | `/api/v1/challenges` | JSON array of `{id, title, description, language, durationSeconds}` read from PostgreSQL |
| GET | `/api/v1/challenges/search` | Paginated `{content,page,size,totalElements,totalPages}` with `q`, `language`, `difficulty`, `objective`, `sort` |
| GET | `/api/v1/challenges/{id}` | One challenge or `404` |
| POST / PUT / DELETE | `/api/v1/challenges`, `/api/v1/challenges/{id}` | ADMIN challenge CRUD; DELETE is a logical delete (`active=false`) |
| GET | `/api/v1/me` | `{id,email,displayName,roles[],entitlement,preferences}` |
| PUT | `/api/v1/me/preferences` | Updated profile |
| POST | `/api/v1/attempts` | `201` attempt created; the same `Idempotency-Key` returns `200` |
| PUT | `/api/v1/attempts/{id}/audio` | `202` audio accepted for asynchronous evaluation |
| GET | `/api/v1/attempts`, `/api/v1/attempts/{id}` | Attempts owned by the authenticated user only |
| GET | `/api/v1/dashboard/summary` | Personal aggregates |
| GET | `/api/v1/admin/dashboard/summary` | ADMIN aggregates (no audio, no transcripts) |
| POST | `/api/v1/webhooks/billing` | Signed test-mode billing webhook |
| WS | `/ws/attempts` | Attempt status frames after an `auth` message |
| GET | `/api/v1/instance` | `{"instanceId": "<INSTANCE_ID>"}` |
| POST | `/api/v1/attempts` | Creates an attempt; requires `Idempotency-Key: <uuid>` |
| PUT | `/api/v1/attempts/{id}/audio` | Multipart audio upload (`file`, `durationMs`) for the owning user |
| GET | `/api/v1/attempts` | Own attempts, filtered by `challengeId`, `language`, `status` and paginated |
| GET | `/api/v1/attempts/{id}` | Owned attempt with the persisted score for SCORED. Another user's attempt returns 404. |
| GET | `/actuator/health` | Spring Boot Actuator health (status only, no details) |

Errors are returned as JSON (`timestamp`, `status`, `error`, `message`, `path`) without stack traces.

## Configuration (environment variables only)

| Variable | Example | Notes |
| --- | --- | --- |
| `SPRING_DATASOURCE_URL` | `jdbc:postgresql://postgres:5432/skillcheck` | Required |
| `SPRING_DATASOURCE_USERNAME` | (not committed) | Required |
| `SPRING_DATASOURCE_PASSWORD` | (not committed) | Required |
| `INSTANCE_ID` | `core-a` or `core-b` | Replica identity. If missing, `local` is used and a warning is logged |
| `SKILLCHECK_ENV` | `development` | `qa` and `production` require the three Keycloak settings below. |
| `KEYCLOAK_ISSUER_URI` | Operator supplied | Public issuer for the configured realm. Must use HTTPS in QA and production. |
| `KEYCLOAK_JWK_SET_URI` | Operator supplied | JWKS endpoint reachable by both Core replicas. Must use HTTPS in QA and production. |
| `KEYCLOAK_AUDIENCE` | `skillcheck-api` | Audience included in access tokens. Set explicitly in QA and production. |
| `AUDIO_STORAGE_PATH` | `/data/audio` | Private filesystem shared by both Core replicas. |
| `ATTEMPT_AUDIO_RETENTION_DAYS` | `7` | Fallback when a user has no saved audio retention preference. Valid range is 1–30 days. |
| `FLYWAY_ALLOW_OUT_OF_ORDER` | `false` | One-time opt-in when a reviewed V6/V7 database is missing V5. |
| `WEBSOCKET_ALLOWED_ORIGINS` | `http://127.0.0.1:5173,http://127.0.0.1:8080` | Comma-separated origins allowed to open `/ws/attempts` |
| `BILLING_WEBHOOK_SECRET` | (not committed) | HMAC-SHA256 secret of the test-mode billing provider. Empty disables the webhook with `503` |

The server listens on port `8080`. See [`.env.example`](.env.example). Never commit a real `.env`.

## Recording and evaluation

Discovery is public. Starting an English attempt and performing its first upload require DEMO_PREMIUM. Attempt ownership also applies to administrators. The client asks for consent before recording.

Creation replays the caller's UUID idempotency key with HTTP 200. PostgreSQL serializes first uploads by attempt. A repeated upload returns HTTP 202 with the current status and preserves the original audio. Consult the owned attempt after a network interruption. SCORED includes persisted components, transcript, tip and methodology. Sprint 3 uses synthetic speech-to-text and rule-based clarity. A bounded PostgreSQL lease recovers pending evaluation. The score and terminal state commit together.

Audio expiry uses the preference saved at upload time. Existing audio keeps its earlier deadline while retroactive policy is pending. Expiry preserves metadata and scores. Reconciliation removes stale generated files only when their locked database row has no matching reference.

## Real-time attempt status (`/ws/attempts`)

The client opens the socket and has **five seconds** to send
`{"type":"auth","token":"<jwt>"}`. The token is validated with the same `JwtDecoder` used by the REST
API; a missing, malformed or expired token closes the socket with code **`4401`**. After
authentication the server sends `{"attemptId","status","progress"}` frames, but only to the sessions
of the user that owns the attempt. Allowed origins come from `WEBSOCKET_ALLOWED_ORIGINS`.

### Two-replica limitation

`AttemptStatusChangedEvent` is published in memory and delivered by the replica that processed the
attempt. With `core-a` and `core-b` behind the load balancer, a client connected to the other replica
does not receive the frame. The front end must therefore poll `GET /api/v1/attempts/{id}` as a
fallback (for example every two seconds while the status is `UPLOADED`/`PROCESSING`). A shared
pub/sub channel is a follow-up, not part of Sprint 3.

## Billing webhook (`POST /api/v1/webhooks/billing`)

The controller reads `@RequestBody byte[]` and verifies
`X-SkillCheck-Signature: t=<unix>,v1=<hex>` where
`v1 = HMAC-SHA256(BILLING_WEBHOOK_SECRET, t + "." + rawBody)`. Timestamps outside a 300-second window
and mismatched digests (compared with `MessageDigest.isEqual`) return a generic `400`.

- `id` is recorded in `processed_events`; a repeated identifier returns `{"status":"duplicate"}`.
- `checkout.session.completed` sets `plan = DEMO_PREMIUM` in `user_entitlements` and returns
  `{"status":"processed"}`.
- Any other type returns `{"status":"ignored"}`.
- `livemode: true` is rejected with `400`; a missing secret returns `503`.

## OpenAPI

`springdoc-openapi-starter-webmvc-ui` exposes `/v3/api-docs` and `/swagger-ui.html`. The committed
contract is [`docs/api/openapi.json`](../../../docs/api/openapi.json); `OpenApiContractTest` fails
when a contract path or method is missing from it. The document declares the `bearerAuth` scheme and
one tag per module.

## Database

Flyway runs on startup (`src/main/resources/db/migration`):

- `V1__create_challenges_table.sql`: `challenges` table, `duration_seconds` checked to 60-90.
- `V2__seed_challenges.sql`: the three synthetic Spanish challenges, inserted with
  `ON CONFLICT (id) DO NOTHING` so `core-a` and `core-b` can start against the same database.
- `V5__create_attempts_table.sql`: `attempts` table with the challenge foreign key, the
  `(user_id, idempotency_key)` unique constraint, the `(user_id, created_at DESC)` and `status`
  indexes, and the optional `audio_object_key`. Audio bytes are never stored in PostgreSQL.
- `V3`-`V6` add the Sprint 3 challenge columns, user tables, attempts and scores in that order,
  including the WP-96 attempts table described above.
- `V7__create_processed_events.sql`: `processed_events(event_id PK, type, received_at)` for billing
  webhook idempotency.

V8 adds the score-to-attempt foreign key if the V6 installation lacked it. For a database already
at V6 or V7 with V5 absent, confirm the migration history and back up the database. Apply the
upgrade once with FLYWAY_ALLOW_OUT_OF_ORDER=true. Verify V5, V8 and fk_scores_attempt before turning
the override off. Resolve any orphan score using an approved data repair before retrying. New databases
use normal migration order.

The catalog is not hardcoded in Java; the API always reads it from PostgreSQL. Hibernate only
validates the schema (`ddl-auto: validate`).

## Build and test

Run from `apps/api` (the Maven parent):

```powershell
.\mvnw.cmd -B verify        # Windows
./mvnw -B verify            # Linux / macOS
```

The default Maven suite includes unit and WebMvc contracts. Run AttemptPostgresIT explicitly
against a disposable loopback PostgreSQL database and an empty private audio directory. Supply
SKILLCHECK_TEST_POSTGRES_URL, SKILLCHECK_TEST_POSTGRES_USER, SKILLCHECK_TEST_POSTGRES_PASSWORD and
SKILLCHECK_TEST_AUDIO_PATH from the local test fixture. This suite creates separate test schemas and
checks concurrent upload, evaluation recovery, ownership, audio retention, billing rollback, and a
historical Flyway upgrade.

```powershell
mvn -B -f apps/api/pom.xml -pl core -am -Dtest=AttemptPostgresIT test
```

## Run locally

From `apps/api`, with PostgreSQL available and the environment variables above exported:

```powershell
.\mvnw.cmd -B -pl core spring-boot:run
```

## Docker

The build context is `apps/api` because the image needs the Maven parent:

```powershell
cd apps/api
docker build -f core/Dockerfile -t skillcheck-core:local .
docker run --rm -p 8080:8080 `
  -e SPRING_DATASOURCE_URL=jdbc:postgresql://<host>:5432/skillcheck `
  -e SPRING_DATASOURCE_USERNAME=<user> -e SPRING_DATASOURCE_PASSWORD=<password> `
  -e INSTANCE_ID=core-a skillcheck-core:local
```

Multi-stage image: Maven + JDK 21 build stage, `eclipse-temurin:21-jre-alpine` runtime, non-root
user, port 8080. Local Compose uses the same image for `core-a` and `core-b`. Docker Hub publication and authorized EC2 deployment require separate evidence.

## Status

- Implemented and covered by unit/WebMvc tests: endpoints, instance fallback, JSON error handling.
- Compose and hosted smoke checks cover the live PostgreSQL topology. Use `node scripts/demo.mjs backend` and record the exact run results separately.
