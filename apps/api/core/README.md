# SkillCheck Core API (`apps/api/core`)

Spring Boot 3.5 service (Java 21, Maven) for the Sprint 2 demo (Jira WP-92). It exposes the
challenge catalog stored in PostgreSQL and the identity of the running replica.

Layers: `Controller -> Service -> Repository (Spring Data JPA)`, package `ec.edu.uce.skillcheck.core`.

## Endpoints

Contract: Sprint 2 `openapi.json` (kit).

| Method | Path | Response |
| --- | --- | --- |
| GET | `/api/v1/challenges` | JSON array of `{id, title, description, language, durationSeconds}` read from PostgreSQL |
| GET | `/api/v1/instance` | `{"instanceId": "<INSTANCE_ID>"}` |
| GET | `/actuator/health` | Spring Boot Actuator health (status only, no details) |

Errors are returned as JSON (`timestamp`, `status`, `error`, `message`, `path`) without stack traces.

## Configuration (environment variables only)

| Variable | Example | Notes |
| --- | --- | --- |
| `SPRING_DATASOURCE_URL` | `jdbc:postgresql://postgres:5432/skillcheck` | Required |
| `SPRING_DATASOURCE_USERNAME` | (not committed) | Required |
| `SPRING_DATASOURCE_PASSWORD` | (not committed) | Required |
| `INSTANCE_ID` | `core-a` or `core-b` | Replica identity. If missing, `local` is used and a warning is logged |

The server listens on port `8080`. See [`.env.example`](.env.example). Never commit a real `.env`.

## Database

Flyway runs on startup (`src/main/resources/db/migration`):

- `V1__create_challenges_table.sql`: `challenges` table, `duration_seconds` checked to 60-90.
- `V2__seed_challenges.sql`: the three synthetic Spanish challenges, inserted with
  `ON CONFLICT (id) DO NOTHING` so `core-a` and `core-b` can start against the same database.

The catalog is not hardcoded in Java; the API always reads it from PostgreSQL. Hibernate only
validates the schema (`ddl-auto: validate`).

## Build and test

Run from `apps/api` (the Maven parent):

```powershell
.\mvnw.cmd -B verify        # Windows
./mvnw -B verify            # Linux / macOS
```

Tests are unit and `@WebMvcTest` tests with a mocked service; they do not need a database.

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
