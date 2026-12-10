# Keycloak identity overlay (WP-104) — DEV only

`infra/compose.identity.yaml` adds Keycloak, the single OIDC authority of SkillCheck (Master Specification A-06, §8.1, R05), to the local DEV stack defined in `infra/compose.yaml`.

> **DEV only.** Keycloak runs with `start-dev` over plain HTTP, imports synthetic users with known passwords and uses a local database. **This overlay is not for QA or PROD.** QA/PROD identity (production mode, TLS, real secrets from a secret store, Google credentials) is pending and requires its own reviewed change.

## What the overlay adds

| Service / item | Purpose |
| --- | --- |
| `keycloak-db` | `postgres:16-alpine`, Keycloak's own database. Volume `keycloak-db-data`. Only on the internal `identity` network. |
| `keycloak` | `quay.io/keycloak/keycloak:26.8.2`, `start-dev --import-realm`. On `identity` (internal) **and** `ingress`, because a published port does not work on an `internal: true` network. Published on `127.0.0.1:8180`. |
| `core-a`, `core-b` | Merged with `compose.yaml`: join `identity` (to reach `http://keycloak:8080`) and receive `KEYCLOAK_ISSUER_URI`, `KEYCLOAK_JWK_SET_URI`, `KEYCLOAK_AUDIENCE`. Existing variables (`INSTANCE_ID`, datasource) are unchanged. |
| `web` | The overlay supplies build-time OIDC values and sets the matching runtime issuer and CSP origin. |
| `realm-skillcheck.json` | Realm `skillcheck`, imported at startup (mounted read-only). An existing realm is not overwritten on restart. |

The Keycloak healthcheck queries `/health/ready` on management port 9000 with a bash `/dev/tcp` request, because the image has no `curl` or `wget`.

## Start and stop

Run from the repository root. Create your private `infra/.env` from `infra/.env.example` first and replace every `change-me-dev-only` value. `infra/.env` is git-ignored; never commit it.

```sh
cp infra/.env.example infra/.env   # then edit the values
docker compose -f infra/compose.yaml -f infra/compose.identity.yaml --env-file infra/.env config > /dev/null && echo CONFIG_OK
docker compose -f infra/compose.yaml -f infra/compose.identity.yaml --env-file infra/.env up -d --build
docker compose -f infra/compose.yaml -f infra/compose.identity.yaml --env-file infra/.env ps
python tests/smoke/smoke_keycloak.py        # python3 on Linux
docker compose -f infra/compose.yaml -f infra/compose.identity.yaml --env-file infra/.env down   # keeps volumes
```

The overlay fails fast if `KC_BOOTSTRAP_ADMIN_USERNAME`, `KC_BOOTSTRAP_ADMIN_PASSWORD`, `KEYCLOAK_DB_NAME`, `KEYCLOAK_DB_USER` or `KEYCLOAK_DB_PASSWORD` is missing (`${VAR:?}` without defaults).

The smoke test reads `KEYCLOAK_BASE_URL` (default `http://127.0.0.1:8180`) and checks the discovery document, the issuer and an `RS256` signing key in the JWKS. Exit code `0` means every check passed.

- Admin console: `http://127.0.0.1:8180/admin` with the bootstrap admin from `infra/.env`.
- Account console: `http://127.0.0.1:8180/realms/skillcheck/account`.

## Realm `skillcheck`

| Setting | Value |
| --- | --- |
| Registration | enabled; email login allowed |
| Brute-force protection | enabled |
| Password policy | `length(8)` |
| Access token lifespan | 300 s (5 min) |
| SSO session idle timeout | 1800 s (30 min) |
| Realm roles | `USER`, `ADMIN`. `USER` is part of `default-roles-skillcheck`, so every self-registered user gets it. `ADMIN` is assigned manually. |

### Client `skillcheck-web`

- Public client (no secret), Authorization Code flow with PKCE `S256`. Implicit flow and direct access grants (password grant) are disabled.
- Redirect URIs (`/*`), web origins (exact) and post-logout redirect URIs for: `http://127.0.0.1:5173`, `http://127.0.0.1:8080`, `https://localhost` (Capacitor), `http://tauri.localhost`, `https://tauri.localhost`, `tauri://localhost` (Tauri).
- Token mappers:
  - `skillcheck-api-audience` (`oidc-audience-mapper`): adds `skillcheck-api` to `aud` in the access token.
  - `realm-roles` (`oidc-usermodel-realm-role-mapper`): writes realm roles to `realm_access.roles` in the access token. The default `roles` client scope is kept and writes the same claim name, so no second roles claim exists.

### DEV users (synthetic)

| Username / email | Realm roles | DEV-only password |
| --- | --- | --- |
| `learner@skillcheck.test` | `USER` | `Learner-dev-only-2026` |
| `admin@skillcheck.test` | `USER`, `ADMIN` | `Admin-dev-only-2026` |

These passwords are **DEV-only test values** published on purpose so the team can log in locally. They are not secrets and must never exist in QA or PROD. Both users have verified emails, first and last names and no required actions, so Keycloak 26 does not force an "update profile" step.

## Why two Keycloak URLs?

| Variable | Value | Used for |
| --- | --- | --- |
| `KEYCLOAK_ISSUER_URI` | `http://127.0.0.1:8180/realms/skillcheck` | Compare with the `iss` claim |
| `KEYCLOAK_JWK_SET_URI` | `http://keycloak:8080/realms/skillcheck/protocol/openid-connect/certs` | Download the signing keys |
| `KEYCLOAK_AUDIENCE` | `skillcheck-api` | Require `aud` to contain the API |

The browser reaches Keycloak at `127.0.0.1:8180`, so that public URL (`KC_HOSTNAME`) is the issuer written into every token, and the backend must compare `iss` against exactly that value. Inside Docker, `127.0.0.1` is the container itself, so the backend cannot download keys from there. It uses the internal service name `keycloak:8080` on the `identity` network instead. `KC_HOSTNAME_BACKCHANNEL_DYNAMIC=true` lets Keycloak answer backchannel requests on `keycloak:8080` while tokens keep the public issuer.

Consequences:

- **Always open the apps with `127.0.0.1`, not `localhost`.** The issuer, the redirect URIs and the web origins are registered with `127.0.0.1`. Login through `http://localhost:...` fails the redirect check or produces a token whose issuer does not match.
- The backend must not use issuer discovery from `KEYCLOAK_ISSUER_URI` inside containers (that URL is unreachable there). Configure the issuer and the JWK set URI separately.

### Android emulator (known limitation, pending)

Inside the Android emulator, `127.0.0.1` is the emulator itself. DEV mobile login needs either `adb reverse tcp:8180 tcp:8180` (keeps the `127.0.0.1` issuer and is the recommended DEV option) or the host alias `10.0.2.2`, which would produce a different issuer and redirect origin. The realm is not changed for this; mobile login against this overlay is **not yet verified**.

## Google sign-in (DEV, manual, not in Git)

The realm file intentionally has **no Google identity provider**, because it would require a client secret. To enable it locally:

1. In Google Cloud Console create an OAuth client ID of type *Web application* and add the authorized redirect URI:
   `http://127.0.0.1:8180/realms/skillcheck/broker/google/endpoint`
2. Keep the values only in your private environment, for example `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in `infra/.env`. Never commit them.
3. Open `http://127.0.0.1:8180/admin` → realm `skillcheck` → *Identity providers* → *Google*. Paste the client ID and secret and save. Users who sign in with Google receive the `USER` default role.
4. The configuration lives in the `keycloak-db-data` volume. Deleting the volume removes it; repeat the steps.

Google sign-in is **not configured or tested** in this change.

## Values for other modules

Backend (WP-94) receives the three `KEYCLOAK_*` variables above from the overlay. Expected token contract: issuer `http://127.0.0.1:8180/realms/skillcheck`, `RS256` signature, `aud` contains `skillcheck-api`, roles in `realm_access.roles` (`USER`, `ADMIN`).

For a local Vite session without a web container, configure the same values in `apps/web/.env.local`:

```sh
VITE_AUTH_MODE=oidc
VITE_OIDC_AUTHORITY=http://127.0.0.1:8180/realms/skillcheck
VITE_OIDC_CLIENT_ID=skillcheck-web
```

## Known limitations

- DEV only: `start-dev`, HTTP, synthetic users. No QA/PROD identity yet.
- Google identity provider not configured (manual DEV steps above).
- Android emulator issuer/loopback limitation (see above); mobile login not verified.
- Gateway CORS for `http://127.0.0.1:5173` is not required in DEV because the Vite dev server proxies `/api/v1` same-origin to the gateway; any gateway CORS change will be handled in WP-105.
- The realm is imported only when it does not exist. To re-import after editing `realm-skillcheck.json`, delete the realm in the admin console or remove the `keycloak-db-data` volume (DEV data loss).
