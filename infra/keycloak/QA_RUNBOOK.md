# Keycloak and OIDC for QA

## Reuse authorized identity first

Use the authorized HTTPS Keycloak realm if one exists. Confirm its exact issuer, administrative owner, certificate trust and ability to register three separate public clients. `compose.registry.yaml` consumes the realm. The loopback DEV overlay and its synthetic users belong in local testing.

If the team has no authorized realm, reuse the existing EC2 host only when it has enough capacity, an approved DNS name and trusted TLS certificate, private PostgreSQL connectivity and an administrator. Use a separate durable Keycloak database and role. Reuse an existing private database server when its owner approves that separation.

## Run Keycloak behind the existing TLS ingress

1. Pin the approved Keycloak image, preferably by verified digest. Run `start` in production mode. Set `KC_DB=postgres` and supply `KC_DB_URL`, `KC_DB_USERNAME` and `KC_DB_PASSWORD` through the approved secret store or a protected host-only file. Start with an empty QA realm or reuse the authorized realm. Keep the DEV realm file out of QA.
2. Set `KC_HOSTNAME` to the approved public HTTPS Keycloak base URL. The issuer is that base plus `/realms/<realm>`. If a shared TLS host uses a prefix, include it in the hostname, set `KC_HTTP_RELATIVE_PATH` and preserve the path through the proxy.
3. For TLS termination at the host proxy, bind the Keycloak HTTP listener to loopback or a private proxy network. Use `KC_HTTP_ENABLED=true` behind that proxy. Set `KC_PROXY_HEADERS=xforwarded` for Nginx and restrict `KC_PROXY_TRUSTED_ADDRESSES` to the actual proxy addresses seen by Keycloak. Override forwarded scheme, host, port and client IP at the proxy. Keep the backend HTTP listener, PostgreSQL, management port 9000 and the admin console private.
4. Provision the initial administrator through restricted access using private bootstrap settings. Remove those settings after provisioning. Keep callback query strings, cookies, tokens and request bodies out of ingress logs. [Keycloak reverse proxy](https://www.keycloak.org/server/reverseproxy) · [Keycloak hostname](https://www.keycloak.org/server/hostname) · [Keycloak containers](https://www.keycloak.org/server/containers)

## Register the QA clients

Configure realm roles `USER` and `ADMIN`. Follow the standard-user policy for approved registrations and assign ADMIN explicitly. Use TLS, RS256 signing and refresh-token rotation with zero reuse. For each public client disable client authentication, service accounts, implicit flow and direct access grants. Enable Standard Flow with PKCE S256 and include the RFC 9207 issuer parameter. Apply the API audience mapper to access tokens and preserve `realm_access.roles`.

| Client | Exact redirect | Exact browser origin |
|---|---|---|
| Web | The approved Web URL and entry path, normally `/`. Register that exact URL for post-logout redirects. | The approved Web origin |
| Android | `edu.uce.skillcheck.mobile:/oauth/callback` | `https://localhost` |
| Windows | `http://127.0.0.1/oauth/callback` for Keycloak 26.8.2 port matching. The app binds an ephemeral port. | `http://tauri.localhost` |

Use separate IDs for Web, Android and Windows. Native logout uses provider confirmation with the public client ID. Validate loopback redirect matching on the authorized Keycloak version. Keep browser-facing endpoints on the issuer origin permitted by the Web CSP. Discovery confirms endpoints. Verify roles, per-client PKCE enforcement and the API audience with an authorized login. [Sprint 3 QA integration](../../docs/workflow/SPRINT3_QA_INTEGRATION.md)

## Exercise the DEV stack locally

Use the ignored DEV environment file described in the [identity overlay README](README.md). Run these commands from the repository root on a host with a working Linux Docker engine and Docker Compose:

```sh
docker info --format '{{.OSType}}/{{.Architecture}}'
docker compose --env-file infra/.env -p skillcheck-identity-local \
  -f infra/compose.yaml -f infra/compose.identity.yaml config --quiet
docker compose --env-file infra/.env -p skillcheck-identity-local \
  -f infra/compose.yaml -f infra/compose.identity.yaml up --build --wait
docker compose --env-file infra/.env -p skillcheck-identity-local \
  -f infra/compose.yaml -f infra/compose.identity.yaml ps
```

Check the DEV loopback binding, the catalog through Web, the two instance IDs and the health of the backing databases. Sign in with the disposable realm identities, check that `GET /api/v1/me` is unauthorized without a token, and confirm that a USER receives 403 and an ADMIN receives 200 from `GET /api/v1/admin/dashboard/summary`. Use an authorized HTTPS realm for physical native callback acceptance.

## Validate before promotion

Set `QA_INGRESS_URL`, `QA_OIDC_AUTHORITY`, `QA_OIDC_CLIENT_ID`, `QA_ANDROID_OIDC_CLIENT_ID` and `QA_WINDOWS_OIDC_CLIENT_ID` in repository variables so branch CI can read them. Set `QA_EC2_PLATFORM` from the actual host architecture and use the authorized `DOCKERHUB_NAMESPACE`. Configure `DOCKERHUB_USERNAME` and `DOCKERHUB_TOKEN` as protected secrets. Keep environment-level publication settings consistent with the issuer and Web client validated by branch CI.

With the approved realm issuer in `QA_OIDC_AUTHORITY`, run:

```sh
set -eu
: "${QA_OIDC_AUTHORITY:?Set the approved HTTPS Keycloak realm issuer}"
discovery=$(curl -fsS --proto '=https' "$QA_OIDC_AUTHORITY/.well-known/openid-configuration")
printf '%s' "$discovery" | jq -e --arg issuer "$QA_OIDC_AUTHORITY" '
  .issuer == $issuer and
  ([.authorization_endpoint, .token_endpoint, .end_session_endpoint, .jwks_uri]
    | all(type == "string" and startswith("https://"))) and
  (.code_challenge_methods_supported | index("S256") != null)
' >/dev/null
jwks=$(printf '%s' "$discovery" | jq -er '.jwks_uri')
curl -fsS --proto '=https' "$jwks" |
  jq -e '.keys | any(.kty == "RSA" and (.use == "sig" or .use == null) and (.alg == "RS256" or .alg == null))' >/dev/null
```

Populate the private environment using [the deployment example](../deploy/.env.example). Match `KEYCLOAK_ISSUER_URI` exactly to the Web image issuer. Set `KEYCLOAK_JWK_SET_URI` to the HTTPS endpoint from discovery and `KEYCLOAK_AUDIENCE` to the mapped value, normally `skillcheck-api`. Both Core replicas need working DNS, egress and TLS trust for JWKS. Use the issuer origin for `SKILLCHECK_CSP_OIDC_ORIGIN`, the app ingress host and optional port for `SKILLCHECK_PUBLIC_HOST`, and the exact Web, Android and Windows origins for `GATEWAY_ALLOWED_ORIGINS`.

Match the EC2 architecture to the manifest platform. Use `linux/amd64` for `x86_64` or `linux/arm64` for `aarch64`. Set `EXPECTED_QA_SHA` to the approved candidate SHA, `QA_EC2_PLATFORM` to the verified platform and `QA_COMPOSE_PROJECT` to the agreed Compose project name. The project name must match the existing QA stack when reusing persisted volumes. Set `QA_MANIFEST` to the path of `deployment-manifest.json` from the `qa-deployment-manifest` artifact. From the repository root, validate the manifest and the resolved configuration:

```sh
set -eu
: "${EXPECTED_QA_SHA:?Set the approved full SHA}"
: "${QA_EC2_PLATFORM:?Set the verified EC2 platform}"
: "${QA_COMPOSE_PROJECT:?Set the QA Compose project name}"
: "${QA_MANIFEST:?Set the manifest artifact file path}"
jq -e --arg sha "$EXPECTED_QA_SHA" '.commit == $sha' "$QA_MANIFEST" >/dev/null
python3 infra/deploy/manifest_env.py "$QA_MANIFEST" \
  --platform "$QA_EC2_PLATFORM" > infra/deploy/.env.qa.images
docker compose --env-file infra/deploy/.env.qa --env-file infra/deploy/.env.qa.images \
  -p "$QA_COMPOSE_PROJECT" -f infra/compose.yaml -f infra/compose.registry.yaml config --quiet
```

Before acceptance, verify the three image digests, TLS and service health on the exact candidate. Confirm authenticated `GET /api/v1/me` through the ingress and both replicas through `GET /api/v1/instance`. Check 401 without a token, 403 for USER and 200 for ADMIN on the administration endpoint. Complete Web login/logout and both packaged native OAuth flows with the authorized realm. [Registry deployment](../README.md) · [Image publication workflow](../../.github/workflows/publish-images.yml)
