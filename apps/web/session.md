# WP-101 session integration

Copy .env.example to .env.local and open the exact redirect origin registered in the DEV realm, normally http://127.0.0.1:5173. OIDC builds require VITE_OIDC_AUTHORITY and VITE_OIDC_CLIENT_ID when VITE_AUTH_MODE is oidc. VITE_API_BASE_URL optionally sets the gateway origin. An unconfigured build serves the public catalog with protected routes closed. Docker accepts the three authentication settings as build arguments. Keycloak supplies the API audience through its mapper.

The OIDC client uses Authorization Code and PKCE. The token store is in memory. Browser session storage is limited to the transient protocol transaction. Callback query parameters are removed before processing. GET can retry once after session renewal. Write requests require an explicit retry. Signing out aborts session requests and clears cached data.

For explicit local mock mode set VITE_AUTH_MODE=mock and use learner@example.test or admin@example.test with a synthetic password of at least eight characters. The local development server handles mock profile requests under /mock-session/api/v1. Mock identities never send their values to protected gateway endpoints. Production builds reject mock mode.

Profile preference changes call PUT /api/v1/me/preferences. The existing backend retention lifecycle and data deletion rights require separate verification. Live Keycloak redirect, refresh and logout should be exercised against the approved local identity overlay.
