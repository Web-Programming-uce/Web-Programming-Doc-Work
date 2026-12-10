# Sprint 3 QA integration candidate

This local candidate is based on `origin/develop` at `b33347f1227678c69acf6e5d705dd36fb08fb233`. Record the committed candidate SHA and image digests after review. The commands below describe reproducible checks without embedding credentials or requiring a cloud deployment.

## Integration decisions

| Finding | Local result | Remaining acceptance |
|---|---|---|
| OIDC configuration was optional in protected web builds and runtime origin policy could drift | Build target, client ID and issuer validation. Nginx validates the built target and issuer, then renders an explicit CSP. Core requires a valid issuer, JWKS and audience in protected environments. | Administrator provisions the TLS issuer, restricted JWKS endpoint, public client, redirect URLs and exact app origins. Verify the deployed web round trip. |
| Web session teardown and real-time authorization | The browser keeps OAuth tokens in memory. PKCE transaction state uses session storage. Logout retains the ID token hint for the provider. Expired WebSocket sessions close and omit further messages. | Validate renewal, logout and expiry on the deployed issuer. Reconnect and polling remain scoped to owned attempts. |
| Native protected identity | Android opens the system browser and handles a private-scheme redirect in a dedicated activity. Windows opens the system browser and binds an ephemeral IPv4 loopback listener. Both use Code with PKCE S256, exact state and issuer checks, signed ID-token verification and memory-only sessions. | Provision exact public clients on the authorized IdP and verify the full external-browser flow on packaged Android and Windows. [RFC 8252](https://www.rfc-editor.org/rfc/rfc8252.html) |
| Scores unavailable through attempt detail | The owned detail includes the persisted score object once SCORED, with metrics, evidence, tips, transcript and methods. The client uses shared ProgressRing and RankBadge. | Retain synthetic-STT labeling. A historical SCORED row with absent score shows an actionable empty state. |
| Free/Premium gate and privacy | An active EN challenge requires DEMO_PREMIUM for attempt creation and upload. Public catalog visibility and reads of owned history remain available. Audio lifetime uses the account preference when received. Owner checks precede score lookup. | Product Owner confirms prospective retention and any retroactive changes. User-driven download/delete and native Stripe Checkout remain separate decisions. |
| Shared UI integration | A single ThemeProvider, external startup script and shared semantic UI styles apply to the product. The laboratory remains independent. | Keyboard and contrast evidence applies to the exercised views. Assistive technology and real packaged WebViews need separate verification. |
| Duplicate and ambiguous audio upload | PostgreSQL serializes row updates. The client reconciles ambiguous results through attempt detail before retrying. Two local replicas share a private audio filesystem. Evaluation recovers stale jobs and persists terminal score with status atomically. | Test with deployment-specific storage and infrastructure failure conditions. Process-local WebSocket delivery converges through REST polling. |
| OpenAPI drift | Challenge IDs are strings and the create slug is required. Duplicate, entitlement, multipart and attempt score/error contracts match the reviewed source. | Confirm code-generated clients and external integration evidence for the promoted SHA. |
| Flyway migration order | V8 adds/validates the score-to-attempt reference. Existing V5–V7 files stay frozen. A reviewed upgrade from V6/V7 can use the explicit temporary out-of-order switch. | Back up before promotion and follow the one-replica upgrade procedure. Validate the target database migration history and reset the switch. [Infrastructure runbook](../../infra/README.md) |
| Promotion evidence | Exact-head review and exact-SHA CI, Browser, Security and local Load checks gate image publication. | Require repository-enforced checks or manual release hold according to the repository policy. Run the real identity stack separately. |

## Environment configuration

| Scope | Required configuration |
|---|---|
| Web build | `VITE_DEPLOYMENT_ENV` selects `development`, `test`, `qa` or `production`. Protected web builds require `VITE_AUTH_MODE=oidc`, `VITE_OIDC_AUTHORITY` with the HTTPS issuer and `VITE_OIDC_CLIENT_ID` for a public PKCE client. Leave `VITE_API_BASE_URL` empty for same-origin web. |
| Protected packaged build | Set `VITE_CLIENT_PLATFORM=android` or `windows`, `VITE_AUTH_MODE=oidc`, the approved HTTPS API origin and realm issuer, and the public ID dedicated to that platform. Retain the same settings for web asset and native compilation. Desktop derives the Vite target from `SKILLCHECK_ENV=DEV\|QA\|PROD`. |
| Backend and ingress | Set the environment and issuer, JWKS, audience, CSP issuer origin, ingress hostname and exact allowed origins according to the registry and Core examples. Use a single private audio volume for both replicas in the single-host topology. Use distinct configurations for QA and PROD. |
| DEV | `compose.identity.yaml` activates the disposable Keycloak realm. Vite mock runs only on the development server or isolated frontend tests. Use the repository synthetic accounts only on a disposable environment. |

Use the repository examples and do not place tokens or private values in build arguments or evidence. [DEV variables](../../infra/.env.example) · [Registry variables](../../infra/deploy/.env.example) · [Web variables](../../apps/web/.env.example)

## Native identity provider registration

| Platform | Public client and callback | Token origin |
|---|---|---|
| Web | Existing web client with the exact deployed application callback and logout URL. | Approved browser application origin. |
| Android | Dedicated client (DEV fixture `skillcheck-android`), redirect `edu.uce.skillcheck.mobile:/oauth/callback`. Use a reachable trusted HTTPS realm even on an emulator. | `https://localhost` for the bundled Capacitor origin. |
| Windows | Dedicated client (DEV fixture `skillcheck-windows`). Register `http://127.0.0.1/oauth/callback` in Keycloak 26.8.2. The binary binds a new ephemeral port at each login and the provider normalizes that port during redirect matching. | `http://tauri.localhost` for the configured WebView2 origin. |

Configure Authorization Code on public clients with client authentication disabled. Require PKCE S256, the RFC 9207 issuer parameter, signed RS256 ID tokens, the API audience and role mapping, and refresh-token rotation with zero reuse. Disable implicit and direct password grants. Keep the registered callback and web origins exact. The Android scheme has the same application identifier in each artifact. Keep DEV, QA and PROD registrations separate and test one installation at a time where the OS would route the private scheme to the same application ID. [Keycloak administration guide](https://www.keycloak.org/docs/latest/server_admin/) · [DEV realm setup](../../infra/keycloak/README.md)

Set `QA_ANDROID_OIDC_CLIENT_ID`, `QA_WINDOWS_OIDC_CLIENT_ID`, `PROD_ANDROID_OIDC_CLIENT_ID` and `PROD_WINDOWS_OIDC_CLIENT_ID` in the corresponding CI build configuration. They differ from the web IDs. The existing environment-specific authorities and API ingress values still apply. The IDs are public build settings.

The native callback is consumed once. Invalid state, wrong issuer, duplicates and timeouts prevent code exchange. Cancellation clears the in-memory PKCE transaction. The app discards expired access tokens and uses a rotating refresh token while its process remains active. Logout clears local state, makes a best-effort refresh-token revocation request and opens the provider confirmation with only the public client ID. Browser history and application logs receive no tokens. Process restart requires a new authorization. Android private-scheme interception can interrupt a login if another app claims the scheme. PKCE protects code redemption even in that case.

## Verification procedure

- Run frozen install on pnpm 12.25.1, the workspace check, Python repository and smoke checks, and Maven verify with Java 21. Run the PostgreSQL integration tests explicitly against a disposable database with the test environment described in `AttemptPostgresIT`. Use its dedicated integration-test selection and retain result counts.
- Run `pnpm --filter @skillcheck/tests e2e` for mock browser tests. The Playwright configuration starts a loopback Vite server in explicit mock mode. On Windows, an independently started mock Vite server can be selected with `E2E_MOCK_EXTERNAL=1` and its loopback `E2E_MOCK_PORT`. Save functional and axe results separately from the real stack.
- For real browser tests, start the built application with authentication and a disposable Keycloak, Gateway, Core and PostgreSQL. Set `E2E_TARGET=integration`, `E2E_BASE_URL`, `E2E_OIDC_AUTHORITY` and the environment's synthetic `E2E_ADMIN_USER` and `E2E_ADMIN_PASSWORD`; then run the same e2e command. The learner case self-registers a disposable test identity. Its browser uses only generated audio. Capture outcomes without auth traces, credentials, cookies or transcripts.
- Run the four k6 scenarios only on a loopback stack or an explicitly authorized load environment. Retain percentiles, failure rates and checks. [Load instructions](../../tests/load/README.md)
- Verify Gitleaks, OSV policy, Trivy image scans and SBOM on the exact build. Attach full evidence and immutable digests to the promotion. [Security workflow](../../.github/workflows/security.yml) · [Image publication](../../.github/workflows/publish-images.yml)

## Observed local evidence

| Check | Result |
|---|---|
| Workspace | `pnpm check` exited 0 after dependencies and Cargo cache were materialized in writable paths. 355 Vitest tests passed and the shared UI measured 118 contrast pairs. In that first sandboxed session the official frozen install with pnpm 12.25.1 exited 1 with `ERR_PNPM_STORE_DIR_OPEN_OPERATION_LOCK`; pnpm 12.5.0 froze the same updated lockfile for local execution without changing the repository pin. The independent review later completed the official frozen install unchanged. |
| Java and database | Java 21 Maven reactor verify exited 0 with 174 passing tests. Five additional PostgreSQL 17 integration tests passed for concurrency, ownership, recovery, retention/privacy, billing atomicity and historical upgrade. |
| Mock browser | All 30 Playwright cases passed. A separate Chromium 158 run checked 54 route, viewport and theme combinations, with no overflow or serious/critical axe findings in the tested views. |
| Real browser | Two Playwright tests passed in the loopback Keycloak, Nginx, Gateway, two Core replica and PostgreSQL stack. The learner registered, logged out and back in, was denied the ADMIN route, consented, recorded generated audio, uploaded it, saw the persisted demo score and opened history. The synthetic ADMIN opened challenge administration. |
| Native | The Windows debug executable built and launched with an isolated WebView2 profile. Android sync failed in the restricted Windows environment when Node's `os.userInfo()` returned `uv_os_get_passwd ENOMEM`; APK and emulator/device validation remain due. |
| Security | Walked the exact-SHA release gates, ran actionlint, Gitleaks, pnpm audit and CycloneDX inventories. OSV reported existing findings and the tracked policy passed. Trivy container scans require the Docker daemon, which was unavailable. No new policy exceptions were introduced. |
| Repository | Python baseline and smoke tests passed, and R01–R26 and the Confluence replacement text were checked against the baseline. |

Local k6 1.3.0 used only the loopback Gateway and synthetic data. All four profiles exited 0 with 100% checks and zero HTTP errors.

| Scenario | HTTP requests | Measured p95 | Threshold result |
|---|---:|---:|---|
| catalog-read | 438 | 19.52 ms HTTP | Pass, below 500 ms |
| search | 193 | 19.86 ms HTTP | Pass, below 800 ms |
| instance-balance | 200 | 6.15 ms HTTP | Pass, each replica handled 100 requests |
| attempts-flow | 12 | 63.9 ms end-to-end; 41.23 ms HTTP | Pass, three attempts finished below 30,000 ms p95 |

## Native OAuth verification follow-up

The native OAuth implementation replaces the protected-build sign-in hold. The previous QA promotion hold still applies until approved native registrations and complete platform acceptance are evidenced.

- Web regression ran against the local Keycloak, Nginx, Gateway, two Core replicas and PostgreSQL stack. Both real Playwright cases passed.
- Native protocol tests against disposable Keycloak 26.8.2 passed for both public clients. They verified the registered redirects, rejection of incorrect redirects and missing S256, RS256 claims, exact CORS origins, refresh rotation, revocation and replay rejection.
- TypeScript tests cover start, valid and invalid callbacks, reuse, expiry, cancellation, renewal, logout and platform mismatch. The complete workspace check returned 0 with 366 Vitest tests. The pinned frozen install remains blocked locally by AppData and the documented lockfile-preserving alternative was used.
- Windows Cargo checks and seven native Rust tests passed. The OAuth-enabled DEV Tauri debug executable built and opened a WebView2 window with an isolated profile.
- Android's six JVM protocol tests and Gradle configuration checks passed. The first APK attempt failed at Capacitor sync with `uv_os_get_passwd ENOMEM`; the independent review reproduced the sync and APK build without that error on an unrestricted workstation (see the review section). No emulator run or physical-device test was obtained. The Windows startup check covers binary launch. Native end-to-end device acceptance is still due on both platforms.

## Independent release review (10 December 2026)

A second engineer re-ran the candidate on a clean workstation to resolve the three checks the earlier session could not complete. Results below replace the blocked rows above; nothing in the candidate changed.

| Check | Independent result |
|---|---|
| Official install | Node 24.22.0 with pnpm 12.25.1 and `pnpm install --frozen-lockfile` exited 0 with "Lockfile is up to date, resolution step is skipped". No alternative pnpm version was used. |
| Workspace | `pnpm check` exited 0: repository baseline (47 required files, R01–R26 and OPT-01), 366 Vitest tests and the Cargo check. |
| Java 21 | Temurin 21.0.13 Maven reactor `verify` exited 0 with 174 tests (158 Core, 16 Gateway). |
| PostgreSQL | Five `AttemptPostgresIT` cases passed on a disposable PostgreSQL 17.7 loopback cluster, including the V7 to V8 out-of-order upgrade. |
| Android | Capacitor sync completed without the earlier `uv_os_get_passwd ENOMEM`; `gradlew assembleDebug` produced `app-debug.apk` (4,756,887 bytes) and `testDebugUnitTest` passed 6 protocol tests. The reported failure was specific to the restricted sandbox, not the candidate. |
| Desktop | Seven Rust tests passed with the system toolchain. |
| Mock browser | 30 of 30 Playwright cases passed on Chromium and Pixel 7 projects. |
| Real identity provider | 33 of 33 protocol checks passed against disposable Keycloak 26.8.2 imported from `infra/keycloak/realm-skillcheck.json`: discovery issuer, S256 enforcement, RFC 9207 `iss`, RS256 ID-token signature, audience and nonce, code replay, wrong verifier and wrong redirect rejection, refresh rotation without reuse, revocation, per-client separation and disabled direct grants. |
| Secrets and workflows | Gitleaks 8.30.1 reported no leaks over 103 commits and over the working tree; actionlint 1.7.12 reported no findings; `git diff --check` was clean. |

Still outstanding and unchanged: no Android or Windows device/browser-app round trip was executed, Docker is unavailable on this workstation so Trivy image scans and the four k6 profiles were not repeated, and the real-stack Playwright run needs the Compose topology. Those remain promotion blockers, not merge blockers.

## Promotion handoff

1. Review and publish the integration changes to `develop` via a reviewed issue PR. Obtain a Jira work item for this cross-module stabilization scope and link the affected sprint issues. Use the exact committed candidate after merge.
2. Obtain the external identity registrations, deployment inputs and end-to-end device evidence for the implemented native callbacks. Keep QA promotion on hold until the release blockers in the delivery report are cleared.
3. Check the authoritative Confluence page version before reconciling the new candidate delta. Preserve R01–R26 and historical verification records. [Confluence change handoff](../requirements/QA_INTEGRATION_FOR_CONFLUENCE.md)
