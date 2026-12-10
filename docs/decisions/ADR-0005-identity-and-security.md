# ADR-0005 — Identity and security

- **Status:** PROPOSED — awaiting technical/security reviewers' ratification
- **Date:** 2026-12-09
- **Decision owner:** Technical/Security reviewers (Master approval register, Section 10.1)
- **Author:** Jostin Lemache (Architect, week 3)
- **Jira:** WP-108
- **Master:** https://uce-group-webprogramming.atlassian.net/wiki/spaces/WPS/pages/295265 · [repository copy](../requirements/SkillCheck_Master_Specification.md) (R03, R05, R26, A-06, A-16, Sections 8.1 and 8.2)

## Context

R05 names Cloudflare, Keycloak and CORS; R26 requires OWASP controls; R03 requires roles. Three clients (browser, Android WebView, Windows WebView2) are public clients that cannot keep a secret. Two Core replicas must validate the same tokens without shared session state.

## Decision

1. **Keycloak is the single OIDC authority.** Realm `skillcheck`; public client `skillcheck-web` with Authorization Code + **PKCE S256**; exact redirect URIs per platform; realm roles `USER` and `ADMIN`.
2. **Tokens:** an audience mapper adds `aud=skillcheck-api`; roles travel in `realm_access.roles`. Plans (`FREE`, `DEMO_PREMIUM`) are business data, not security roles.
3. **JWT validation in Core:** Spring Security resource server validates issuer, signature (JWKS from Keycloak) and audience (`JwtAudienceValidator`); `KeycloakRoleConverter` maps roles to authorities. The WebSocket `/ws/attempts` validates the JWT in its first message (5 s timeout, close code `4401`).
4. **CORS:** strict allowlist of exact origins in the gateway (`GATEWAY_ALLOWED_ORIGINS`), no wildcard, no credentials; WebSocket origins in Core (`WEBSOCKET_ALLOWED_ORIGINS`).
5. **Security headers and CSP** at the Nginx web ingress (`nosniff`, `X-Frame-Options DENY`, `Referrer-Policy no-referrer`, `Permissions-Policy microphone=(self)`, restrictive CSP) and in the Tauri CSP.
6. **Rate limiting** in the gateway with Redis, keyed by client IP from a trusted proxy only; **fail-open** if Redis is unreachable (availability preferred; documented trade-off).
7. **Google OIDC** (as a Keycloak identity provider) and **Cloudflare** edge controls are `PLANIFICADO`.

## Alternatives considered

- **Supabase Auth or a custom login:** rejected by the Master (A-06: Keycloak is the authority).
- **Confidential client with a backend-for-frontend:** stronger token storage, but extra server component and not usable directly by the native wrappers.
- **Implicit flow:** deprecated; PKCE is the current best practice for public clients.
- **Fail-closed rate limiting:** safer against abuse but makes Redis a single point of failure for the whole API.

## Consequences

- **Positive:** stateless validation works on both replicas; standard OIDC; defence in depth (headers, CORS, rate limit, object-level checks in services).
- **Negative:** Keycloak is one more service to operate; fail-open means no rate limit when Redis is down; client OIDC integration and logout are still pending.

## Evidence on `develop`

- `infra/keycloak/realm-skillcheck.json`, `infra/compose.identity.yaml`, `tests/smoke/smoke_keycloak.py` — WP-104, PR #27
- `apps/api/core/src/main/java/ec/edu/uce/skillcheck/core/security/` (`SecurityConfig`, `JwtAudienceValidator`, `KeycloakRoleConverter`) and tests — WP-94
- `apps/api/gateway/.../GatewayCorsConfiguration.java`, `RateLimitConfiguration.java`, `TrustedProxyKeyResolver.java`; tests `RateLimitFailOpenTest`, `RateLimitDisabledTest`, `TrustedProxyKeyResolverTest` — WP-105, PR #29
- `infra/nginx/web.conf` (headers and CSP); `apps/desktop/src-tauri/tauri.conf.json` (CSP) — WP-105, WP-107
- Not present: Google identity provider in the realm, Cloudflare configuration, client-side login

## Open questions

- Instructor expectation for individually named products in R05 (Master EXT-02, pending).
- MFA for `ADMIN` (proposal in Master §8.2, to be confirmed).
- Token storage strategy in native WebViews (to be confirmed with WP-99).
