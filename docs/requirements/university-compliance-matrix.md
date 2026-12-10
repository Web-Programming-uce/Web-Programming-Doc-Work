# University compliance matrix

## Baseline and authority

Repository source was audited on `origin/develop` at `b5a0b740693b91db097cca47ca3bfe18c188ed63`. This revision includes WP-94 through WP-98 and WP-114 through WP-117. Scope, assignments and implementation states are recorded separately.

The academic source for this matrix is the supplied extraction of the reference copy titled `Implementation_Task_WEB_Programming.docx`. The standalone file and an authenticated instructor original were unavailable in the checked project workspace and connected Drive search. Equivalence to the instructor version, submission format and any exceptions require written confirmation. The reference uses “Condition” for the shared store. The supplied WP-118 Jira context identifies Zustand as intended. The two labels are retained here for traceability.

Academic **RF** identifiers describe cross-cutting university evidence. SkillCheck **FR** identifiers describe product outcomes in the [Master Specification](SkillCheck_Master_Specification.md). RF-01 and RF-02 contribute to FR-01 and FR-08. RF-03 and RF-05 contribute to FR-02, FR-06, FR-07 and FR-08 as applicable. RF-06 and RF-07 contribute to FR-03, FR-04, FR-07 and FR-09. RF-04, RF-08, RF-09 and RF-10 span multiple FRs. Complete coverage must be demonstrated independently for each academic row.

## Evidence and status

| Status | Meaning |
|---|---|
| NO INICIADO | No qualifying implementation found. The row identifies the remaining work and expected evidence. |
| EN CURSO | Qualifying source or partial evidence exists. Part of the requirement or its integration still needs implementation. |
| IMPLEMENTADO | Source covers the stated academic requirement. Full verification evidence is still due. |
| VERIFICADO | The cited executed evidence meets the stated scope of the row, including an isolated demo where the assignment permits one. |

Repository paths point to inspected evidence or existing starting points, with planned artifacts called out in the row. Test source denotes coverage available to execute. The lab evidence includes WP-116's recorded measurements. WP-118 reproduced the built lab checks at this baseline in Chromium 158.0.8127.108 using `node apps/ui-labs/scripts/browser-check.mjs`. All three routes passed keyboard flows in both themes and layout checks at 360, 768 and 1280 px. Axe detected zero violations in 24 scans. The shared check passed 62 tests and 118 contrast pairs. Neither an OpenAPI entry, green CI, documentation, nor a component test proves a feature is integrated or deployed. “TBD” means there was no confirmed implementation ticket in the available evidence. WP-118 is the coordination ticket for this audit.

| Status | Rows |
|---|---:|
| NO INICIADO | 13 |
| EN CURSO | 25 |
| IMPLEMENTADO | 4 |
| VERIFICADO | 2 |
| **Total** | **44** |

## Minimum functional requirements

| ID | Academic requirement | SkillCheck implementation or plan | Repository path | Related Jira issue | Verifiable evidence and remaining verification | Status |
|---|---|---|---|---|---|---|
| RF-01 | Authentication with login, logout and secure session management | Keycloak/OIDC resource server and profile are present. Integrate authorization code with PKCE, in-memory tokens and logout in the product. | [Core][core], [product scenarios][ac], [web][web] | WP-94, WP-101 | Source covers protected profile calls. Capture login, expiry, logout and protected-route behavior in the product. | EN CURSO |
| RF-02 | At least two roles with distinct permissions | Core permits public challenge reads and restricts writes and admin summary to ADMIN. USER/ADMIN client routing is pending. | [Core security][security], [product UX][ux] | WP-94, WP-95, WP-98, WP-101, WP-103 | Security test source checks protected requests. Record ADMIN and USER results through the actual client and API. | EN CURSO |
| RF-03 | Create, query, update and delete at least three related entities | Challenge CRUD is implemented. Attempt creation/read/audio update and preference read/update cover subsets. Confirm three related entities and finish justified lifecycle operations. | [Backend source][backend], [migrations][migration], [OpenAPI][openapi] | WP-94, WP-95, WP-96; remaining mapping TBD | Challenge tests, user/attempt migrations and API source. Verify all four operations for each selected related entity and their constraints. | EN CURSO |
| RF-04 | Forms with validation, error messages and feedback | Shared controls and lab validation exist. Integrate validated product forms and server-error feedback. | [UI][ui], [lab report][labreport], [product UX][ux] | WP-95, WP-101, WP-103, WP-115, WP-116 | Lab validation passed on synthetic input. Record valid/invalid submissions and accessible errors against real product contracts. | EN CURSO |
| RF-05 | Search, filters and pagination | Backend challenge search and attempt history filters exist. Wire product catalog/history controls and navigation. | [OpenAPI][openapi], [Core][core], [web][web] | WP-95, WP-96, WP-99, WP-102 | Controller and service source expose filters and pages. Record combined filters, empty results and page boundaries in product UI. | EN CURSO |
| RF-06 | Dashboard with summary indicators | User and admin summary endpoints exist. Integrate dashboard and authorization-aware UI states. | [Core][core], [product UX][ux] | WP-98, WP-103 | Dashboard controller/service tests are present. Verify summaries with a populated store and authentic roles in the product. | EN CURSO |
| RF-07 | API consumption and event notifications or updates | Web consumes legacy catalog REST. Core has WebSocket status and a signed billing receiver. Wire attempt status with REST fallback through ingress. | [web][web], [Core][core], [gateway config][gateway] | WP-98, WP-99, WP-102 | Catalog tests mock fetch. Verify authenticated push and fallback against a running stack through the product client. | EN CURSO |
| RF-08 | Functional mobile, tablet and desktop responsiveness | Web/packaged shell and responsive lab are present. Validate integrated product workflows at all target widths and in packaged clients. | [web][web], [mobile][mobile], [desktop][desktop], [lab report][labreport] | WP-89, WP-90, WP-99, WP-116 | Lab records 360/768/1280 px across routes/themes. Capture responsive product flows on browsers and real WebViews. | EN CURSO |
| RF-09 | Actual database persistence | PostgreSQL/Flyway with Core repositories and transactions for challenges, preferences, attempts, scores and processed events. | [migrations][migration], [Compose][compose], [Core][core] | WP-92, WP-94–WP-98 | Migrations and repository code support actual storage. Record write/read after restart with non-seeded Sprint 3 records on a live database. | IMPLEMENTADO |
| RF-10 | UI, network and service error management | Catalog handles loading, empty, error and retry states. Extend error and retry handling across authenticated product workflows. | [web][web], [Core][core], [product scenarios][ac] | WP-96, WP-99–WP-103, WP-117 | Catalog tests simulate network and invalid data. Exercise timed-out, offline and sanitized service-failure cases end to end. | EN CURSO |

## Unit 1 — React ecosystem

| ID | Academic requirement | SkillCheck implementation or plan | Repository path | Related Jira issue | Verifiable evidence and remaining verification | Status |
|---|---|---|---|---|---|---|
| U1-QUERY | TanStack Query with two queries, one mutation, loading/error states and cache invalidation | Add product queries and mutation with explicit invalidation. Current catalog uses direct fetch. | [web][web] | WP-99 (catalog integration); academic coverage ticket TBD | Manifest and Catalog source show manual fetching. Demonstrate query states, mutation and invalidation/refetch with a test. | NO INICIADO |
| U1-TAILWIND | Substantial Tailwind utility usage and responsive styles | Tailwind v4 token adapter exists. Product toolchain and substantial responsive class use remain due. | [Tailwind adapter][tailwind], [web][web] | WP-114, WP-99 | CSS theme export and usage instructions are present. Build and inspect representative responsive product layouts and utilities. | EN CURSO |
| U1-ZUSTAND | Zustand global store shared across components | Define an appropriate product state slice and consumers. Reference label “Condition” requires source confirmation. | [web][web], [Master §5][master] | TBD; WP-118 clarifies terminology | Product manifest lacks Zustand. Demonstrate cross-component subscription/update without persisting OIDC tokens. | NO INICIADO |
| U1-RHF | Two validated React Hook Form forms | Implement two distinct product forms. Shared controls provide React-compatible refs and events. | [UI][ui], [product UX][ux], [web][web] | WP-115 (controls), WP-101 (profile forms), WP-103 (admin forms); academic coverage ticket TBD | UI usage examples explain register. Record two forms with validation, accessible errors and successful submissions. | NO INICIADO |
| U1-FORMIK | Additional Formik form and practical comparison with React Hook Form | Implement a distinct form and compare validation, integration and maintenance effort on equivalent scenarios. | [UI][ui], [web][web] | WP-115 (controls); academic coverage ticket TBD | UI usage examples explain getFieldProps. Capture Formik behavior and a reproducible comparison with the two RHF forms. | NO INICIADO |
| U1-CHAKRA | Chakra UI integrated or isolated component demonstration | Chakra UI v3 comparative route with real controls, dialog and scoped themes. | [lab][lab], [lab report][labreport] | WP-116 | WP-116 measured the built chunks. WP-118 reproduced the browser flow in both themes and eight axe scans for this route. Isolated academic evidence. | VERIFICADO |
| U1-MUI | Material UI demonstration and customization module | Material UI comparative route with theme overrides, color schemes, real controls and dialog. | [lab][lab], [lab report][labreport] | WP-116 | WP-116 measured the built chunks. WP-118 reproduced the browser flow in both themes and eight axe scans for this route. Isolated academic evidence. | VERIFICADO |

## Unit 2 — Rendering and architecture

| ID | Academic requirement | SkillCheck implementation or plan | Repository path | Related Jira issue | Verifiable evidence and remaining verification | Status |
|---|---|---|---|---|---|---|
| U2-SSR | Next.js server-generated HTML from request-time data | Proposed Week 4 rendering lab. Show request-time data rendered into server HTML. | [Master §5][master] | WP-108 (architecture); implementation ticket TBD | No Next.js implementation at baseline. Compare raw HTML from two no-JavaScript requests with distinct inputs. | NO INICIADO |
| U2-SSG | Next.js page generated statically at build time | Proposed rendering lab with a build-time snapshot. | [Master §5][master] | WP-108 (architecture); implementation ticket TBD | Archive build output and serve the generated page with the source API stopped. | NO INICIADO |
| U2-ISR | Next.js revalidation with verifiable content updates | Proposed rendering lab with configured regeneration. | [Master §5][master] | WP-108 (architecture); implementation ticket TBD | Capture initial HTML, mutate the source, then verify refreshed HTML after revalidation without rebuilding. | NO INICIADO |
| U2-CSR | Next.js interactive screen with browser-side queries | Existing Vite catalog is CSR product evidence. Add the required Next.js browser-query demonstration. | [web][web], [Master §5][master] | WP-108 (architecture); implementation ticket TBD | Capture browser fetch and loading/error/content transitions in the Next.js environment and explain App versus Pages behavior. | NO INICIADO |
| U2-JAMSTACK | Next.js static presentation, APIs and decoupled distribution | Proposed static presentation consuming an independently running API. | [Master §5][master] | WP-108 (architecture); implementation ticket TBD | Verify independent build/deployment units and document update behavior and separate API availability. | NO INICIADO |

## Unit 3 — Communication

| ID | Academic requirement | SkillCheck implementation or plan | Repository path | Related Jira issue | Verifiable evidence and remaining verification | Status |
|---|---|---|---|---|---|---|
| U3-REST | Functional REST endpoints | Product Core REST covers catalog, profile, attempt creation/upload/history and dashboards. | [Backend source][backend], [OpenAPI][openapi], [CI][ci] | WP-94, WP-95, WP-96, WP-98 | Controllers and test source exist. Capture real Sprint 3 requests/responses through the target ingress with a running database. | IMPLEMENTADO |
| U3-WS | Real-time notification or status update via WebSocket | Core authenticates the first message and publishes process-local attempt status. Finish public ingress routing and client delivery. | [Core][core], [gateway config][gateway], [Nginx][nginx] | WP-98, WP-102; routing/delivery follow-up TBD | Handler/publisher tests are present. Prove authenticated delivery across replicas and REST polling fallback. | EN CURSO |
| U3-WEBHOOK | HTTP event receiver with validation and verifiable action | Core verifies the test billing event signature, deduplicates IDs and updates the entitlement. | [Billing source][billing], [migrations][migration] | WP-98 | Webhook tests are available. Replay a signed synthetic event against a running service and verify the persisted entitlement and replay behavior. | IMPLEMENTADO |
| U3-GRAPHQL | Minimal schema with a query and a mutation | Plan an independently runnable Week 4 demonstration. | [Master §4.3][master] | TBD; WP-118 scopes the module | No module at baseline. Execute both operations and preserve schema plus reproducible output. | NO INICIADO |
| U3-GRPC | Independent service-to-service demo with Protocol Buffers | Plan an independently runnable Week 4 server/client demonstration. | [Master §4.3][master] | TBD; WP-118 scopes the module | No module at baseline. Run separate services, generate stubs from the checked-in proto and record a round trip. | NO INICIADO |
| U3-SOAP | Implement or consume a SOAP operation and explain WSDL | Plan an independently runnable Week 4 demonstration including the WSDL and operation. | [Master §4.3][master] | TBD; WP-118 scopes the module | No module at baseline. Show the WSDL contract, a working XML exchange and fault handling. | NO INICIADO |

## Unit 4 — OWASP security

Control references use OWASP Top 10 **2025** category codes. For the detailed control rationale and test plan, use the Sprint 1 guide. Verification entries below distinguish available tests, actual execution and pending evidence. [Published OWASP Top 10:2025](https://top10.owasp.org/2025/) · [Sprint 1 security guide][owaspguide]

| ID | Academic requirement | SkillCheck implementation or plan | Repository path | Related Jira issue | Verifiable evidence and remaining verification | Status |
|---|---|---|---|---|---|---|
| MON-01 | Server-side input validation · A05, A06 | Core validates challenge requests, preferences, attempt metadata and upload limits. Extend scenario coverage at ingress and validate media semantics as needed. | [Core][core], [security guide][owaspguide] | WP-94, WP-95, WP-96 | Validation tests are present. Execute negative boundary and media validation cases against the real stack. | EN CURSO |
| MON-02 | Secure credentials and session management · A04, A07 | Keycloak JWT resource server and web client OIDC design. Complete sign-in/logout, expiry and token-storage evidence. | [Core security][security], [product scenarios][ac] | WP-94, WP-101 | JWT configuration and security tests are inspectable. Validate live OIDC/PKCE, session expiry and memory-only tokens. | EN CURSO |
| MON-03 | Effective rejection of unauthorized actions · A01 | Role checks and owned attempt lookups are implemented. EN practice entitlement enforcement is pending. | [Core security][security], [Core][core] | WP-94–WP-96, WP-98, WP-101, WP-103 | Test source covers selected auth/ownership failures. Record learner-to-admin, cross-account and Free-to-Premium rejections. | EN CURSO |
| MON-04 | Parameterized queries or equivalent injection protection · A05 | Spring Data predicates and bound JDBC parameters are present in assessed Sprint 3 repositories. | [Backend source][backend], [security guide][owaspguide] | WP-95, WP-96, WP-98 | Inspect repository query binding, then run negative search/filter/request cases using synthetic data across the live API. | IMPLEMENTADO |
| MON-05 | Secrets outside source and private data protection · A02, A04 | Environment templates, JWT auth and private local audio storage exist. Verify deployment secrets, provider retention and privacy controls. | [Core][core], [infra][infra], [security guide][owaspguide] | WP-94, WP-96, WP-98; deployment evidence TBD | Configuration contracts and ownership checks are present. Record redacted secrets review, object isolation and expiry/deletion evidence. | EN CURSO |
| MON-06 | Controlled errors without internal detail leakage · A09, A10 | Core error envelope and generic storage failure messaging coexist with frontend catalog errors. Extend failure evidence across gateway and providers. | [Core][core], [web][web], [security guide][owaspguide] | WP-95, WP-96, WP-99 | Review exception handler and tests. Check client errors and operational logs for token, object-key and stack-trace leakage. | EN CURSO |
| MON-07 | Justified CORS, cookies and CSRF · A01, A02, A07 | Gateway allowlist and stateless bearer security configuration exist. Verify deployed OIDC cookies and WebSocket origin policy. | [gateway][gateway], [Core security][security], [security guide][owaspguide] | WP-91, WP-94, WP-98, WP-101 | Config/test source is inspectable. Capture allowed/denied origins, credential policy and session/CSRF rationale through ingress. | EN CURSO |
| MON-08 | Documented review of known vulnerabilities · A03, A08, A09 | Security plan calls for dependency, container and secret review. Record a versioned findings log and dispositions for all stacks. | [security guide][owaspguide], [CI][ci] | TBD; WP-118 tracks academic evidence | No complete run and triage record evidenced. Publish dated scan inputs, tool versions, results and dispositions. A lockfile policy check alone has narrower scope. | NO INICIADO |

## Unit 5 — UI/UX trends

| ID | Academic requirement | SkillCheck implementation or plan | Repository path | Related Jira issue | Verifiable evidence and remaining verification | Status |
|---|---|---|---|---|---|---|
| U5-RESPONSIVE | Responsive and adaptive design | Lab and legacy web use responsive layouts. Extend across the integrated product and native wrappers. | [lab report][labreport], [web][web], [product UX][ux] | WP-99–WP-103, WP-116, WP-117 | WP-116 reports 18 lab viewport/theme combinations with no overflow. Record product flows at 360/768/1280 px and on native WebViews. | EN CURSO |
| U5-MOBILE-FIRST | Mobile-first layout and interactions | Lab uses responsive CSS and common controls. Apply and validate small-screen-first behavior on product routes. | [lab][lab], [product UX][ux] | WP-99–WP-103, WP-116, WP-117 | Lab 360 px evidence is scoped. Verify small-screen hierarchy, control reachability and enlargement in the product. | EN CURSO |
| U5-MINIMALISM | Functional and minimal design | Lab foregrounds task completion. Product specs define visual priority and error states. | [lab][lab], [product UX][ux] | WP-99–WP-103, WP-116, WP-117 | Lab task flow was exercised. Review implemented product layouts and capture usability evidence with representative tasks. | EN CURSO |
| U5-DARK | Persistent Dark Mode | Shared provider supports light, dark and system; stores preference and sets initial theme. Product adoption is pending. | [UI][ui], [lab report][labreport], [web][web] | WP-114, WP-116, WP-99 | Shared tests cover storage and system changes and lab uses the provider. Verify reload persistence and startup theme on product clients. | EN CURSO |
| U5-MICRO | Microinteractions for status and feedback | Shared dialogs, toasts, spinners and skeletons have focus/feedback or reduced-motion behavior. Integrate them in product flows. | [UI][ui], [lab report][labreport] | WP-115, WP-116, WP-99–WP-103 | WP-116 recorded keyboard dismissal and reduced-motion spinner behavior. Validate product focus, progress announcements and reduced motion. | EN CURSO |
| U5-A11Y | Accessibility and inclusion | Shared labels, focus management, contrast and axe tests exist. Product and manual assistive-tech validation remain due. | [UI][ui], [lab report][labreport], [product UX][ux] | WP-114–WP-117, WP-99–WP-103 | Lab reports 24 axe scans and 118 token pairs. Verify product keyboard use and NVDA, JAWS, VoiceOver, Android Capacitor and Windows WebView2/Tauri behavior. | EN CURSO |
| U5-DESIGN-SYSTEM | Design System | Private workspace library provides semantic tokens, local Poppins, theme control and 13 components plus ToastRegion. Reference gallery uses the public API. | [UI][ui], [lab report][labreport], [web][web] | WP-114, WP-115, WP-116, WP-99 | Lab and package evidence cover the system itself. Capture adoption and consistency in actual product routes. | EN CURSO |
| U5-AI | AI-assisted interfaces with documented limitations | Evaluation has synthetic STT and deterministic clarity. Shared ES/EN tips are auxiliary educational content. Product AI integration and truthful states are pending. | [Core][core], [shared][shared], [product scenarios][ac] | WP-97, WP-102, WP-117; real provider ticket TBD | Fake adapter, rule logic and tests exist. Validate consented ES/EN processing with a real provider and demonstrate uncertainty/failure handling in the product. | EN CURSO |

## Scope boundary and follow-up

PWA is explicitly excluded from the reference assignment. Product architecture and Week 4 academic demonstrations have separate evidence requirements. WP-118 makes the six communication mechanisms and the five rendering topics traceable without assigning unverified delivery owners. The current group record and instructor exception are in Master §10.2. [Master Specification][master]

[ac]: ../product/acceptance-criteria-sprint-3.md
[backend]: ../../apps/api/core/src/main/java/ec/edu/uce/skillcheck/core
[billing]: ../../apps/api/core/src/main/java/ec/edu/uce/skillcheck/core/billing
[ci]: ../../.github/workflows/ci.yml
[compose]: ../../infra/compose.yaml
[core]: ../../apps/api/core/README.md
[desktop]: ../../apps/desktop
[gateway]: ../../apps/api/gateway/src/main/resources/application.yml
[infra]: ../../infra/README.md
[lab]: ../../apps/ui-labs
[labreport]: ../frontend/ui-kits-comparison.md
[master]: SkillCheck_Master_Specification.md
[migration]: ../../apps/api/core/src/main/resources/db/migration
[mobile]: ../../apps/mobile
[nginx]: ../../infra/nginx
[openapi]: ../api/openapi.json
[owaspguide]: ../sprint-1/WP-31_Security_and_OWASP_Implementation_Guide.md
[security]: ../../apps/api/core/src/main/java/ec/edu/uce/skillcheck/core/security
[shared]: ../../packages/shared/README.md
[tailwind]: ../../packages/ui/tailwind-theme.css
[ui]: ../../packages/ui/README.md
[ux]: ../product/ux-specs-sprint-3.md
[web]: ../../apps/web
