# SkillCheck infrastructure

Dennis retains WP-91 ownership. Darwin Toapanta implemented this emergency recovery for the Scrum team.

## DEV and CI

Use Docker Engine and Compose 2.24.4 or newer. The default project is `skillcheck-dev`, with loopback ports 8081 for the gateway and 8080 for web. Database, core and balancer ports stay internal.

```sh
node scripts/demo.mjs start
node scripts/demo.mjs status
node scripts/demo.mjs stop
```

The launcher starts Gateway, PostgreSQL, two replicas and the balancer. When the web package and Dockerfile are present, it also builds web and verifies its same-origin API on `http://127.0.0.1:8080`. Use `node scripts/demo.mjs backend` to explicitly exercise the backend. Stop preserves PostgreSQL volumes. The service expects the root-context `apps/web/Dockerfile` to serve `apps/web/dist` from `/usr/share/nginx/html` on port 80 in Nginx. The rendered config proxies `/api/v1/**` and `/ws/**` to Gateway (see [Edge configuration](#edge-configuration-wp-105)).

The base DEV stack serves the public catalog. The [DEV identity overlay](keycloak/README.md) builds the web client for OIDC, starts the local Keycloak realm and configures both Core replicas. Mock identity is available in the isolated Vite test server.

## Edge configuration (WP-105)

Request path: `web` Nginx (`infra/nginx/web.conf`) → `gateway` (Spring Cloud Gateway) → `load-balancer` Nginx (`infra/nginx/load-balancer.conf`) → `core-a` / `core-b`.

| Concern | Where | Behaviour |
| --- | --- | --- |
| REST | all hops, `/api/v1/**` | Keep-alive upstream connections (`Connection ""`); gateway response timeout 10 s; load balancer retries the other replica on error/timeout. |
| WebSocket | all hops, `/ws/**` | Gateway route `skillcheck-ws` to `${GATEWAY_WS_UPSTREAM_URL:-ws://load-balancer:8080}` (the `ws://` scheme enables the upgrade). Nginx `/ws/` locations set `Upgrade`/`Connection "upgrade"` and 3600 s read/send timeouts. The gateway's 10 s HTTP response timeout does not close WebSocket sessions (verified idle for 30 s). Each socket stays on the replica that accepted it; Core events are replica-local (see the Core README). |
| Body size | both Nginx `/api/v1/` | `client_max_body_size 12m`, matching Core multipart limits (10 MB file, 12 MB request). Larger bodies get `413` from the web Nginx before reaching the gateway. |
| CORS | gateway, `/api/v1/**` | Exact allowlist `GATEWAY_ALLOWED_ORIGINS`; methods `GET, HEAD, OPTIONS, POST, PUT, DELETE`; headers `Accept, Content-Type, Authorization, Idempotency-Key`; exposed `X-Request-Id, Location`; no credentials. |
| WebSocket origins | Core | Core checks `Origin` on `/ws/attempts` itself. Proxies forward the browser `Origin` unchanged. DEV accepts Vite on `http://127.0.0.1:5173` and `http://localhost:5173` for REST CORS and WebSocket. |
| Request ID | gateway | `X-Request-Id` is kept when it is a valid UUID, otherwise replaced by a new UUID; it is sent to Core and returned to the client (also on `429`). |
| Shared audio | `core-a`, `core-b` | Named volume `audio-data` at `/data/audio` (`AUDIO_STORAGE_PATH`). The Core image creates `/data/audio` owned by the non-root `skillcheck` user, so a new volume is writable. |

### Security headers (`web.conf`)

Set at `server` level with `always`, so they are added to every response, including errors such as `413`. Locations must not use their own `add_header` (it would drop the inherited ones). Core's duplicate `X-Frame-Options` / `X-Content-Type-Options` are hidden with `proxy_hide_header`.

```text
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
Referrer-Policy: no-referrer
Permissions-Policy: microphone=(self)
Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; media-src 'self' blob:; font-src 'self'; connect-src 'self' <OIDC origin> <WebSocket origin>; object-src 'none'; base-uri 'self'; frame-ancestors 'none'
```

- `Permissions-Policy: microphone=(self)` allows recording on the app origin only; without it some browsers block the microphone.
- `script-src 'self'` permits the same-origin startup script and keeps inline scripts blocked.
- Web's entrypoint validates the target environment and OIDC and WebSocket sources before rendering the Nginx template. DEV identity uses loopback origins. QA and PROD require a specific HTTPS issuer origin and WSS ingress.

### Rate limiting (gateway, optional)

`RequestRateLimiter` backed by Redis applies to `/api/v1/**` only (not WebSocket or health). It is **off by default** (`SKILLCHECK_GATEWAY_RATE_LIMIT_ENABLED=false`): the base stack and CI create no limiter and open no Redis connection. The WP-106 overlay (`compose.datastores.yaml`) enables it and passes `SPRING_DATA_REDIS_*`.

| Variable | Default | Meaning |
| --- | --- | --- |
| `SKILLCHECK_GATEWAY_RATE_LIMIT_ENABLED` | `false` | Turn the limiter on |
| `SKILLCHECK_GATEWAY_RATE_LIMIT_REPLENISH_RATE` | `10` | Tokens added per second per client IP |
| `SKILLCHECK_GATEWAY_RATE_LIMIT_BURST_CAPACITY` | `20` | Maximum burst per client IP |
| `SKILLCHECK_GATEWAY_RATE_LIMIT_REQUESTED_TOKENS` | `1` | Cost of one request |
| `SKILLCHECK_GATEWAY_RATE_LIMIT_TRUSTED_PROXIES` | `web` | Internal proxy hosts/IPs whose `X-Forwarded-For` is trusted |

Rejected requests get `429` with `X-RateLimit-Remaining`, `X-RateLimit-Burst-Capacity`, `X-RateLimit-Replenish-Rate` and `X-RateLimit-Requested-Tokens`.

- **Fail-open.** If Redis is unreachable, Spring Cloud Gateway 4.3.5 `RedisRateLimiter` logs `Error calling rate limiter lua` and **allows** the request (`X-RateLimit-Remaining: -1`). Redis timeouts are 500 ms, so each request is delayed by up to about 0.5 s while Redis is down; monitor that log as an alert.
- **Health is independent of Redis.** `management.health.redis.enabled` is always `false`. Because the limiter fails open, a Redis outage must not mark the gateway `DOWN` and make Compose or a load balancer remove a gateway that still serves traffic.
- **Client IP.** The key is the client IP. `X-Forwarded-For` is trusted **only when the TCP peer is the internal web Nginx** (`SKILLCHECK_GATEWAY_RATE_LIMIT_TRUSTED_PROXIES`, default `web`, re-resolved every 10 s off the request path); then the last entry, which that Nginx appends from the real peer (`$proxy_add_x_forwarded_for`), is used and earlier client-supplied entries are ignored. Any other peer, such as a direct call to the DEV gateway port 8081, is keyed by its own address and its `X-Forwarded-For` is ignored, so a forged header cannot skip the limit. If the proxy name does not resolve, nothing is trusted. Behind an additional QA host proxy, the web Nginx sees that proxy as the peer; per-client limits there need the host proxy's address handling reviewed.

### Verification

```sh
python tests/smoke/smoke_edge.py   # CORS, X-Request-Id, 413, WebSocket 101, security headers
```

QA and PROD use the configured `GATEWAY_ALLOWED_ORIGINS` for both REST CORS and Core WebSocket origin checks. Same-origin web requests and native WebView requests use exact origins. Core's named `audio-data` volume is shared by both replicas on the same Docker host.

## AWS Academy QA and PROD

1. Use only the approved EC2 instance and architecture. Install Docker Engine and Compose 2.24.4+. If required, authenticate to Docker Hub with an approved account and credential helper or `docker login --password-stdin` from the secret store.
2. Download the reviewed QA workflow's `deployment-manifest.json` and verify its commit and namespace. Select `linux/arm64` instead on the approved ARM host.

   ```sh
   cd infra
   python3 deploy/manifest_env.py /path/to/deployment-manifest.json --platform linux/amd64 > .env.qa.images
   cp deploy/.env.example .env.qa
   chmod 600 .env.qa
   ```

3. Populate `.env.qa` privately using the table below. Use project `skillcheck-qa`. For instructor-approved PROD use project `skillcheck-prod`, separate environment values, database and volumes, and reviewed PROD image digests. The web image is built with its environment's OIDC adapter. An approved PROD release must rebuild the web image for the PROD authority and client ID.
4. Configure the host TLS ingress for the approved DNS name to proxy to the chosen loopback web port, preserving the path and Host. Allow 443 only from the authorized audience and restrict SSH (22) to approved operators. Keep 5432, 8080, 8081 and the loopback web port closed on the security group.
5. Use the same options for `config --quiet`, `pull`, `up -d --wait`, `ps`, `stop` or `restart`. Keep the named database volume during maintenance.

   ```sh
   docker compose --env-file .env.qa --env-file .env.qa.images -p skillcheck-qa \
     -f compose.yaml -f compose.registry.yaml config --quiet
   ```

6. Run the catalog, load-balancer and authenticated user smoke from outside EC2 against the approved HTTPS ingress. Verify native clients there and record image digests, deployment commit and results. Two replicas on one EC2 instance show replica balancing and recovery.

| QA/PROD setting | Required value |
| --- | --- |
| `SKILLCHECK_ENV` | `qa` or `production`, matching the Web image build target. |
| `KEYCLOAK_ISSUER_URI` | The exact public HTTPS issuer advertised by the approved realm. Match the bundled `VITE_OIDC_AUTHORITY`. |
| `KEYCLOAK_JWK_SET_URI` | The HTTPS signing-key endpoint reachable from the Core containers. |
| `KEYCLOAK_AUDIENCE` | The exact audience emitted for the Core API by the public OIDC client. |
| `SKILLCHECK_CSP_OIDC_ORIGIN` | The issuer's HTTPS origin including any non-default port. |
| `SKILLCHECK_PUBLIC_HOST` | Approved ingress host and optional port. The edge derives its WSS source from this value. |
| `GATEWAY_ALLOWED_ORIGINS` | Exact ingress and approved native origins, separated by commas without spaces. Android typically uses `https://localhost` and Windows uses `http://tauri.localhost`. |
| `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `WEB_PORT` | Separate database credentials and local ingress port. |

The identity administrator provides an HTTPS realm supporting public clients with Authorization Code and PKCE S256. Register the exact application redirect and post-logout URIs and web origins for the deployed web and native builds. Configure the audience mapper and the `USER` and `ADMIN` roles. The QA and PROD Core containers join a private project egress network for HTTPS JWKS retrieval. They have no published host ports.

Set public repository variables `QA_INGRESS_URL`, `QA_OIDC_AUTHORITY`, `QA_OIDC_CLIENT_ID`, `PROD_INGRESS_URL`, `PROD_OIDC_AUTHORITY` and `PROD_OIDC_CLIENT_ID` so CI can build and validate the corresponding protected-branch bundles. Keep any environment-scoped QA publication overrides consistent with the repository inputs. GitHub's QA image job builds the QA web bundle only after exact-SHA CI, repository, browser, security and local load workflows pass. Browser workflow mocks and loopback load runs provide distinct evidence from authenticated testing of the deployed candidate.

The web edge access log records the method, normalized path, protocol, response status, size and timing. Apply the same privacy rule at the host TLS ingress and any forwarding proxy: omit the request line, query parameters, request bodies, authorization and cookie headers, and Referer. OIDC callback query parameters must stay out of logs and traces. Use restricted access and short retention for error logs and keep verbose HTTP logging disabled.

See the [QA runbook](../docs/workflow/QA_RUNBOOK.md).

### One-time upgrade of a database missing V5

Use this procedure only after reviewing the historical schema, the migration output from a restored backup, and the approved maintenance window. A clean database uses the default `FLYWAY_ALLOW_OUT_OF_ORDER=false`.

1. Stop writes and both Core replicas. Back up PostgreSQL and verify that the backup can be restored. Check Flyway history for V6 or V7 already applied with V5 missing.
2. For that legacy history, set `FLYWAY_ALLOW_OUT_OF_ORDER=true` in the private environment file and start only `core-a`. Verify applied V5 and V8, existing record counts and the `fk_scores_attempt` constraint before restoring traffic. Investigate any migration failure before retrying.
3. Restore `FLYWAY_ALLOW_OUT_OF_ORDER=false` and recreate both Core replicas with the reviewed environment. Confirm both are healthy before reopening ingress.
