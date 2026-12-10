# Datastores overlay (WP-106) — DEV only

`infra/compose.datastores.yaml` adds Redis, MongoDB and Qdrant to the local DEV stack in `infra/compose.yaml`. Together with the existing PostgreSQL they provide the four datastores required by **R11** (Master Specification §6, A-07).

> **DEV only.** Synthetic credentials from a private `infra/.env`, no TLS, no backups, single instances. **This overlay is not for QA or PROD.** QA/PROD datastores (managed services or hardened containers, secret store, backups, retention jobs) are pending.

## Four-store summary (R11)

| Category | Store | Image | Status in this repository |
| --- | --- | --- | --- |
| Relational | PostgreSQL | `postgres:16-alpine` (`compose.yaml`) | Used by Core |
| Cache | Redis | `redis:7.4.12-alpine` | Provisioned; no application code uses it yet |
| Document | MongoDB | `mongo:7.0.50` | Provisioned with validated collections; no application code uses it yet |
| Vector | Qdrant | `qdrant/qdrant:v1.20.3` | Provisioned with `knowledge_v1`; no application code uses it yet |

Versions are the newest patches available on 09 December 2026: Redis 7.4.12 (latest 7.x), MongoDB 7.0.50 (latest 7.0.x), Qdrant v1.20.3 (latest stable v1.x release). Helper images: `curlimages/curl:8.24.0` (`qdrant-init`) and `python:3.12.16-alpine` (`datastores-smoke`).

## Per-store responsibilities (Master §6)

| Store | What it holds | Who can connect | Retention and deletion |
| --- | --- | --- | --- |
| PostgreSQL | Users, roles, challenges, attempts, scores, learning paths, entitlements, audit index | Core only (`data` network) | Business records; user-scoped reads via the API |
| Redis | Challenge catalog cache, rate-limit counters, bounded processing state, WebSocket coordination | Core (`data`) and the gateway (`cache`, rate limiting only) | Ephemeral: no persistence (`--appendonly no`), `maxmemory 128mb` with `allkeys-lru` eviction, TTL per data class. Never durable transcripts. |
| MongoDB | Extracted document text, chunk metadata, ingestion manifests, prompt/rubric versions | Core only (`data`), as `MONGO_APP_USERNAME` with `readWrite` on `skillcheck_docs` only. The root user is for initialisation and administration. | TTL index on `expiresAt` for `documents`, `chunks`, `ingestion_manifests`; `deletedAt` marks soft deletion; deletion cascade by `documentId` |
| Qdrant | Versioned embeddings for approved global and user-private knowledge (`knowledge_v1`) | Core only (`data`), with the API key | Points carry `owner_id`, `visibility`, `review_status`, `language`; delete by document ID and model version |

### MongoDB collections (`skillcheck_docs`)

Created by `mongo-init.js` with strict `$jsonSchema` validators (invalid inserts fail with code 121). Field names follow §7.2 in camelCase.

| Collection | Required fields | Indexes |
| --- | --- | --- |
| `documents` | `documentId`, `ownerId`, `visibility` (`private`/`global`), `sourceType`, `reviewStatus` (`pending`/`approved`/`rejected`), `language` (`es`/`en`), `storageObjectId`, `createdAt`; optional `expiresAt`, `deletedAt` | unique `documentId`; `(ownerId, reviewStatus)`; TTL `expiresAt` |
| `chunks` | `chunkId`, `documentId`, `ownerId`, `visibility`, `reviewStatus`, `language`, `chunkIndex`, `text`, `embeddingModelVersion`, `createdAt`; optional `expiresAt`, `deletedAt` | unique `chunkId`; `(documentId, chunkIndex)`; `(ownerId, reviewStatus)`; TTL `expiresAt` |
| `ingestion_manifests` | `manifestId`, `documentId`, `ownerId`, `status`, `embeddingModelVersion`, `createdAt`; optional `expiresAt`, `deletedAt` | unique `manifestId`; `documentId`; TTL `expiresAt` |
| `prompt_versions` | `promptId`, `version`, `purpose`, `language`, `modelVersion`, `template`, `createdAt` | unique `(promptId, version)`; no TTL (immutable audit trail) |

The TTL index (`expireAfterSeconds: 0`) removes a document when its `expiresAt` time has passed (MongoDB checks about once a minute). Documents without `expiresAt`, or with `null`, never expire. The TTL index is a backstop. It cannot delete the matching Qdrant points or storage objects, so the Core retention job (pending) must delete derived vectors by `documentId` before or at expiry.

### Qdrant collection `knowledge_v1`

`qdrant-init.sh` (one-shot `qdrant-init` service) creates `knowledge_v1` with **Cosine** distance and vector size `${EMBEDDING_DIM:-1536}`, plus **keyword payload indexes** on `owner_id`, `visibility`, `review_status` and `language`. These indexes let Qdrant apply the ACL filter (owner/visibility/review status) efficiently as part of the vector search, instead of filtering results afterwards.

The script is idempotent: if the collection exists it is **not** recreated (data is kept), and the payload index requests are accepted again as no-ops. `EMBEDDING_DIM` must match the embedding model. Changing it requires a new versioned collection (for example `knowledge_v2`), not an edit of `knowledge_v1`.

## Networks: least-privilege decision

| Network (all `internal: true`) | Members |
| --- | --- |
| `data` | PostgreSQL, Core replicas, Redis, MongoDB, Qdrant, `qdrant-init`, `datastores-smoke` |
| `cache` (new) | Redis and the gateway only |

The gateway needs Redis for rate limiting (WP-105). Putting it on `data` would also expose PostgreSQL, MongoDB and Qdrant to it, while the Master Specification says only Core accesses the stores. Redis therefore joins `data` (for Core) **and** the new `cache` network, which only Redis and the gateway share. Verified from inside the gateway container: Redis is reachable, while `postgres`, `mongo` and `qdrant` do not even resolve.

**No datastore port is published.** A published port does not work on an `internal: true` network (same trap as WP-104). For DEV, reach the stores from inside the Compose network (`docker compose exec`, or the `datastores-smoke` helper). If a developer really needs host access (for example a GUI client), add a personal, uncommitted override that publishes `${DEV_BIND_ADDRESS:-127.0.0.1}:<port>` **and** attaches the store to a non-internal network. This is disabled by default and must not be committed.

## Start and stop

Run from the repository root. Add the variables below to your private, git-ignored `infra/.env` (copy from `infra/.env.example` and replace every `change-me-dev-only`).

```sh
docker compose -f infra/compose.yaml -f infra/compose.datastores.yaml --env-file infra/.env config > /dev/null && echo CONFIG_OK
docker compose -f infra/compose.yaml -f infra/compose.datastores.yaml --env-file infra/.env up -d --build
docker compose -f infra/compose.yaml -f infra/compose.datastores.yaml --env-file infra/.env ps
python tests/smoke/smoke_datastores.py        # python3 on Linux
docker compose -f infra/compose.yaml -f infra/compose.datastores.yaml --env-file infra/.env down   # keeps volumes
```

Combine with the identity overlay by adding `-f infra/compose.identity.yaml`. The `qdrant-init` service exits with code 0 after it finishes. `docker compose ps -a` shows it as `Exited (0)`.

### Variables

| Variable | Purpose |
| --- | --- |
| `REDIS_PASSWORD` | Redis `requirepass`; also given to the gateway as `SPRING_DATA_REDIS_PASSWORD` |
| `MONGO_ROOT_USERNAME`, `MONGO_ROOT_PASSWORD` | MongoDB root user (initialisation/administration only) |
| `MONGO_APP_USERNAME`, `MONGO_APP_PASSWORD` | Application user, `readWrite` on `skillcheck_docs` only |
| `QDRANT_API_KEY` | Qdrant `api-key` header (all endpoints except health probes) |
| `EMBEDDING_DIM` | Vector size of `knowledge_v1` (default 1536, not a secret) |

Every secret uses `${VAR:?}` with no default, so Compose stops with a clear error if one is missing.

### Initialisation behaviour

- **MongoDB:** `mongo-init.js` runs **only the first time**, when the `mongo-data` volume is empty. Editing the script later has no effect on an existing volume. To re-run it in DEV, stop the stack and remove the volume. **This deletes all local MongoDB data:**

  ```sh
  docker compose -f infra/compose.yaml -f infra/compose.datastores.yaml --env-file infra/.env down
  docker volume rm skillcheck-dev_mongo-data
  ```

  Changing `MONGO_APP_PASSWORD` in `.env` after the first start does not update the existing user either.
- **Qdrant:** `qdrant-init` runs on every `up` and is safe to repeat (`docker compose ... run --rm qdrant-init`).
- **Line endings:** `qdrant-init.sh` is stored with LF. Because this repository has no `.gitattributes` and Windows checkouts may use `core.autocrlf=true`, the service strips CR characters before running the script.

## Healthchecks

- Redis: `redis-cli ping`, password passed through `REDISCLI_AUTH` (not `-a`, so it is not visible in the process list).
- MongoDB: `mongosh --eval "db.adminCommand('ping').ok"`. `ping` is allowed without authentication, so no credential is placed on the command line.
- Qdrant: the image has no `curl`/`wget` and `/bin/sh` is `dash`, so the check calls `bash -c` with a `/dev/tcp` request to `/healthz` on port 6333. Health endpoints do not require the API key (verified: `/healthz` → 200 without key, `/collections` → 401 without key).

## Smoke test

`python tests/smoke/smoke_datastores.py` (standard library only) runs on the host:

1. **MongoDB** via `docker compose exec mongo mongosh`: authenticates as the application user, pings, checks the four validated collections, the `(ownerId, reviewStatus)` and TTL indexes, that an invalid insert is rejected and that the user cannot read `admin`.
2. **Redis and Qdrant** via `docker compose --profile smoke run --rm datastores-smoke`, a one-shot container on the internal `data` network that runs the same script with `--in-network`: RESP `PING` without AUTH is rejected, `AUTH` + `PING` returns `+PONG`, eviction policy is `allkeys-lru`; Qdrant `/healthz`, API key enforcement and `knowledge_v1` configuration and payload indexes.

Options: `--compose-file` (repeatable) and `--env-file`. Secrets are read from the environment and never printed. Exit code `0` only when every check passes.

## Gateway values (take effect with WP-105)

The overlay gives the gateway `SKILLCHECK_GATEWAY_RATE_LIMIT_ENABLED=true`, `SPRING_DATA_REDIS_HOST=redis`, `SPRING_DATA_REDIS_PORT=6379`, `SPRING_DATA_REDIS_PASSWORD`, the `cache` network and a dependency on a healthy Redis. The current gateway has no Redis client or rate limiter, so it ignores these values and behaves as before. They take effect when WP-105 adds the Redis rate limiter.

## Known limitations

- DEV only: single instances, no TLS, no backups, synthetic credentials.
- No Core code uses Redis, MongoDB or Qdrant yet. Core can reach them on `data`, but connection settings for Core are not added here (owned by the Core module).
- The rate limiter needs WP-105; today the gateway ignores the Redis settings.
- Retention/deletion jobs (cascade MongoDB → Qdrant → storage) are pending in Core. The MongoDB TTL index is only a backstop.
- `smoke_datastores.py` has no unit tests yet (`python -m unittest discover -s tests/smoke` runs only the existing gateway tests).
