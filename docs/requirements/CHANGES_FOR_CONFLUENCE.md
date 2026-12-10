# Confluence change package — WP-118

## Baseline and authority

Repository baseline: `origin/develop` at `b5a0b740693b91db097cca47ca3bfe18c188ed63`.

Repository target: [Master Product & Technical Specification](SkillCheck_Master_Specification.md). See the [university compliance matrix](university-compliance-matrix.md) for requirement IDs and evidence. The university source is the supplied extract from a reference copy. Instructor-original equivalence and approvals remain pending. [Authoritative Confluence page](https://uce-group-webprogramming.atlassian.net/wiki/spaces/WPS/pages/295265)

## OpenCode synchronization procedure

1. Open the current authoritative page and record its version and latest editor/time. Compare the sections and previous anchors below against the current version. Preserve any concurrent edits and resolve overlapping text with the Product Owner and relevant approvers before publishing.
2. Apply every replacement in order. Each hunk is in zero-context Git diff format. Lines beginning with `-` are previous text. Lines beginning with `+` are exact revised Markdown after removing the first character. A line containing only `+` adds a blank line. The `@@` coordinates refer to repository Markdown, not Confluence editor line numbers. Each trailing `␠` encodes one original ASCII space for lossless comparison.
3. Resolve repository-relative links against the reviewed GitHub revision when transferring them to the page. Preserve the label, intent and destination. Check the rendered headings, tables and links and compare the revised wording to the reviewed repository document. Confirm the R01–R26 requirement rows are exactly preserved.
4. Record the reviewed GitHub revision, Confluence page version and remaining decisions in WP-118 after synchronization. Follow the repository workflow for publication and promotion. [Git workflow](../workflow/GIT_WORKFLOW.md)

## Unresolved decisions

- Instructor confirmation of the assignment reference, evidence format, named security products and the four-student group exception. See Master EXT-02 and EXT-03.
- Architecture acceptance of the Next.js lab and its router strategy, publication of WP-108 artifacts, ownership of the three Week 4 communication modules and the reserved ADRs. Coordinate any later update to the legacy OPT-01 wording in AGENTS.md through the repository owner.
- Approval of the challenge creation ID contract, scoring precision, Checkout initiation and provider event mapping, audio rights and retention policy, and real speech provider selection. Product UI integration and environment-specific QA remain due. See Master §13.2.

## Exact replacements

### 1. Document preamble

Update the document role and evidence policy using the reference extract and the Sprint 3 audit. See matrix All rows. The baseline anchor is **Master Product & Technical Specification**.

```diff
@@ -16,2 +16,3 @@ version: "1.0-RC1 — Foundational team baseline for ratification"
-**Governing rule:** All mandatory requirements in Section 1 must be designed, implemented and verified. The optional item is explicitly distinguished.␠␠
-**Decision state:** Product scope is stakeholder-defined. Technical selections in the architecture are the team's **recommended working baseline**, subject to formal team ratification. No implementation, deployment or QA verification is claimed.
+**Governing rule:** R01–R26 govern the product. The university delivery also requires the academic evidence described in Sections 1.2–1.3 and tracked in the compliance matrix.
+
+**Decision state:** Product scope is stakeholder-defined. Technical selections in the architecture are the team's **recommended working baseline**, subject to formal team ratification. Section 13 records implementation evidence and outstanding verification at the audited baseline.
```

### 2. 1.2 Historical rendering requirement (verbatim)

Preserve the historical OPT-01 wording and separate mandatory evidence from platform adoption. See matrix U2-SSR through U2-JAMSTACK. The baseline anchor is **1.2 Optional requirement (verbatim)**.

```diff
@@ -56 +57 @@ The following **26 requirements are mandatory** for SkillCheck. Their descriptio
-## 1.2 Optional requirement (verbatim)
+## 1.2 Historical rendering requirement (verbatim)
```

### 3. 1.2 Historical rendering requirement (verbatim)

Preserve the historical OPT-01 wording and separate mandatory evidence from platform adoption. See matrix U2-SSR through U2-JAMSTACK. The baseline anchor is **1.2 Optional requirement (verbatim)**.

```diff
@@ -58 +59 @@ The following **26 requirements are mandatory** for SkillCheck. Their descriptio
-The requirement below remains **optional**, even though QA and PROD have `x` marks. The optional heading takes precedence over those environment marks.
+The historical label and entry below are retained for traceability. The university assignment requires evidence of SSR, SSG, ISR, CSR and Jamstack with Next.js. Section 5 distinguishes that obligation from product framework adoption.
```

### 4. 1.2 Historical rendering requirement (verbatim)

Preserve the historical OPT-01 wording and separate mandatory evidence from platform adoption. See matrix U2-SSR through U2-JAMSTACK. The baseline anchor is **1.2 Optional requirement (verbatim)**.

```diff
@@ -60 +61 @@ The requirement below remains **optional**, even though QA and PROD have `x` mar
-| ID | Exact optional requirement text | QA | PROD |
+| ID | Exact historical requirement text | QA | PROD |
```

### 5. 1.3 Requirement interpretation and acceptance rules

Record the six mechanisms from the university reference and preserve unresolved instructor clarifications. See matrix U3-REST through U3-SOAP, MON-01 through MON-08. The baseline anchor is **1.3 Requirement interpretation and acceptance rules**.

```diff
@@ -69 +70,2 @@ The requirement below remains **optional**, even though QA and PROD have `x` mar
-- **Named examples and ambiguities:** R05 names Cloudflare, Keycloak and CORS; the working baseline implements all three. R14 provides several protocol names; the working baseline provides REST, WebSocket and webhooks while treating SOAP as a clarification item. R23 states `SDD , ODD`; the team supplied the expansions **Spec-Driven Development** and **Organic Driven Development** on 02 December 2026. Apply specification-first implementation and feedback-driven iteration, documenting acceptance criteria, tests and changes. Instructor acceptance and evidence remain to be verified.
+- **Academic communication scope:** R14 sets a minimum of three methods for SkillCheck. The university reference requires individual evidence of REST, WebSocket, Webhook, GraphQL, gRPC and SOAP. The first three are core product mechanisms. GraphQL, gRPC and SOAP are planned as independent Week 4 demonstrations. See Section 4.3 and the [university compliance matrix](university-compliance-matrix.md).
+- **Named controls and terminology:** R05 names Cloudflare, Keycloak and CORS. The working baseline includes all three in the design. Instructor expectations for individually named security products remain open under EXT-02. R23 states `SDD , ODD`. The team supplied the expansions **Spec-Driven Development** and **Organic Driven Development** on 02 December 2026. Document specification, tests and feedback-driven iterations, then confirm instructor acceptance.
```

### 6. 1.4 Mandatory requirement-to-design matrix

Update the OPT-01 evidence row while keeping R01–R26 frozen. See matrix U2-SSR through U2-JAMSTACK. The baseline anchor is **1.4 Mandatory requirement-to-design matrix**.

```diff
@@ -104 +106 @@ The table maps every requirement to a specific architecture component, implement
-| OPT-01 | Optional SSR/SSG/ISR/CSR | Deferred; not claimed as covered | Platform engineering |
+| OPT-01 | University rendering evidence | Next.js SSR, SSG, ISR, CSR and Jamstack are mandatory academic demonstrations. Implementation and verification are pending. | Architecture and platform engineering |
```

### 7. 2.4 Functional scope

Translate academic UI/UX topics into product scope using WP-114 through WP-117. See matrix U5-RESPONSIVE through U5-AI. The baseline anchor is **2.4 Functional scope**.

```diff
@@ -155,0 +158,4 @@ The table maps every requirement to a specific architecture component, implement
+**UI/UX scope.** Design product routes mobile-first, with adaptive layouts and an uncluttered hierarchy that supports task completion. The shared Design System supplies semantic tokens, persistent Dark Mode with light/dark/system preferences, labels, focus indicators and reduced-motion alternatives. Use microinteractions for pending actions, success, errors and status changes, with text or semantic feedback alongside color and motion.
+
+**Accessibility and AI-assisted interfaces.** Record keyboard, contrast and assistive-technology evidence for each workflow. Explain how scoring and feedback are generated and present review-required or failed states without a fabricated score. Distinguish synthetic results from provider-generated evaluations. PWA is excluded from the academic assignment.
+
```

### 8. 2.5 Commercial definition

Describe test-mode payments as a product goal and identify the current signed test receiver. See matrix RF-07, U3-WEBHOOK. The baseline anchor is **2.5 Commercial definition**.

```diff
@@ -160 +166,2 @@ The table maps every requirement to a specific architecture component, implement
-**Payments:** Stripe Checkout remains in test mode and must never use live API keys, live charges or a genuine paid subscription during the semester demonstration. The backend activates only a `DEMO_PREMIUM` entitlement from a verified test event.␠␠
+**Payments:** The planned Stripe Checkout demonstration uses test mode only. The semester demonstration prohibits live API keys, live charges and genuine paid subscriptions. The current backend billing receiver grants `DEMO_PREMIUM` from a verified test event. See Section 13 for the outstanding Checkout and provider-adapter decisions.
+
```

### 9. 3.1 Challenge cycle

Describe the merged WP-96 flow and the intended short-recording policy. See matrix RF-04, RF-07, RF-10, U3-REST. The baseline anchor is **3.1 Challenge cycle**.

```diff
@@ -167 +174 @@ The table maps every requirement to a specific architecture component, implement
-`Choose challenge → grant microphone permission → record 60–90 s → upload securely → transcribe → calculate measurable metrics → evaluate clarity → compute score → deliver feedback → recommend next challenge → retain result.`
+`Choose challenge → grant consent and microphone permission → record toward the 60–90 s target → create or recover attempt → upload multipart audio → evaluate → show status and available feedback.`
```

### 10. 3.1 Challenge cycle

Describe the merged WP-96 flow and the intended short-recording policy. See matrix RF-04, RF-07, RF-10, U3-REST. The baseline anchor is **3.1 Challenge cycle**.

```diff
@@ -169 +176 @@ The table maps every requirement to a specific architecture component, implement
-Real-time text display is optional; final transcript and results are required after submission. Audio processing must remain recoverable after temporary network failures and must not duplicate an attempt if a user retries.
+Challenge duration is a target. Warn before submitting less than 60 s and apply the duration penalty for an otherwise valid upload. The current endpoint accepts 1,000–180,000 ms of submitted duration metadata. Keep the same attempt-creation key on retry and check owned attempt detail after an ambiguous upload. Section 13 records the remaining retry and results contracts. Real-time transcription is optional. The product goal includes final transcript and results after reliable evaluation.
```

### 11. 3.2 Scoring contract, 3.3 Cross-platform and language parity, and new 3.4 Interaction and verification rules

Reflect Java scoring and synthetic STT, and record shared design-system and manual accessibility evidence requirements. See matrix U5-DARK, U5-MICRO, U5-A11Y, U5-DESIGN-SYSTEM, U5-AI. The baseline anchor is **3.2 Scoring contract**.

```diff
@@ -190,0 +198,2 @@ Filler lists are language-specific and context-aware. In Spanish, words such as
+**Sprint 3 output.** Blank transcripts, fewer than 20 words or STT confidence below 0.6 produce `REVIEW_REQUIRED` without a score or rank. Evaluation exceptions can produce `FAILED`. The Java pipeline currently rounds the three components before aggregating and uses synthetic STT with deterministic clarity. Formula precision and provider validation are tracked in Section 13.
+
```

### 12. 3.2 Scoring contract, 3.3 Cross-platform and language parity, and new 3.4 Interaction and verification rules

Reflect Java scoring and synthetic STT, and record shared design-system and manual accessibility evidence requirements. See matrix U5-DARK, U5-MICRO, U5-A11Y, U5-DESIGN-SYSTEM, U5-AI. The baseline anchor is **3.3 Cross-platform and language parity**.

```diff
@@ -194,0 +204,6 @@ The same authenticated user, challenge catalog, score calculation and progress A
+## 3.4 Interaction and verification rules
+
+Apply the same semantic tokens, Poppins typography, visible focus, reduced-motion alternatives and text feedback across product routes. Keep the theme preference across reloads and respect system changes in automatic mode. The theme preference is separate from identity credentials. Keep dialogs keyboard-operable, restore focus after dismissal and avoid repeated announcements for timers or decorative loading elements.
+
+WP-114 implements theme and token support, WP-115 provides shared UI components, WP-116 records scoped keyboard, contrast and axe evidence for the lab, and WP-117 defines product UX and bilingual feedback. Product integration, manual NVDA, JAWS and VoiceOver checks, Android Capacitor WebView and Windows WebView2/Tauri validation remain pending. Automated tests cover selected states and do not establish WCAG certification. [Shared UI](../../packages/ui/README.md) · [Lab evidence](../frontend/ui-kits-comparison.md) · [Product UX](../product/ux-specs-sprint-3.md)
+
```

### 13. 4.3 Gateway, traffic and communication mechanisms

Distinguish Core implementation from independent Week 4 deliverables and pending ingress evidence. See matrix U3-REST through U3-SOAP. The baseline anchor is **4.3 Gateway, traffic and communication mechanisms**.

```diff
@@ -243 +258,3 @@ No component needs an additional top-level folder: microfrontends are composed i
-| Requirement | Recommended implementation | Contract / purpose |
+Spring Cloud Gateway is the product routing layer. Nginx provides the repository's Sprint 2 ingress/load-balancing topology. AWS Application Load Balancer remains the target deployment design. Public WebSocket routing and multi-replica delivery still require verification and implementation work as detailed in Section 13.
+
+| Mechanism | Delivery scope | Baseline implementation and evidence needed |
```

### 14. 4.3 Gateway, traffic and communication mechanisms

Distinguish Core implementation from independent Week 4 deliverables and pending ingress evidence. See matrix U3-REST through U3-SOAP. The baseline anchor is **4.3 Gateway, traffic and communication mechanisms**.

```diff
@@ -245,5 +262,6 @@ No component needs an additional top-level folder: microfrontends are composed i
-| API Gateway | Spring Cloud Gateway | Central API routing, request IDs, endpoint-level quotas, route policy and observability |
-| Load Balancer | AWS Application Load Balancer in target deployment | TLS routing, health checks and distribution across application replicas |
-| Method 1: REST/HTTPS | Browser/packaged apps ↔ Spring Gateway/API | Identity-aware CRUD, catalog, attempts, scores, learning paths |
-| Method 2: WebSocket/WSS | Gateway ↔ authenticated client | Asynchronous analysis status updates and progress event delivery |
-| Method 3: signed webhooks | Stripe test → backend; backend → n8n | Verified payment-state and automation events with idempotent processing |
+| REST/HTTPS | Core SkillCheck | Core implements catalog, profile, attempt and summary endpoints. Capture authenticated end-to-end requests through the target ingress. |
+| WebSocket/WSS | Core SkillCheck | Core registers `/ws/attempts` and authenticates its first message. Verify client delivery, ingress upgrade, replica behavior and REST polling fallback. |
+| Signed Webhook | Core SkillCheck | The test billing endpoint verifies a signature and deduplicates event IDs before applying entitlement changes. Demonstrate a verified event and persisted outcome. Checkout initiation and n8n callbacks are separate contracts. |
+| GraphQL | Independent Week 4 academic module | Pending. Deliver an executable schema and demonstrate one query and one mutation. |
+| gRPC | Independent Week 4 academic module | Pending. Deliver a Protocol Buffers contract and a reproducible exchange between separate client and service processes. |
+| SOAP | Independent Week 4 academic module | Pending. Deliver or consume an executable operation, explain its WSDL and capture the exchange. |
```

### 15. 4.3 Gateway, traffic and communication mechanisms

Distinguish Core implementation from independent Week 4 deliverables and pending ingress evidence. See matrix U3-REST through U3-SOAP. The baseline anchor is **4.3 Gateway, traffic and communication mechanisms**.

```diff
@@ -251 +269 @@ No component needs an additional top-level folder: microfrontends are composed i
-Webhooks and WebSockets are distinct communication methods; REST remains the primary synchronous API. SOAP is present among examples in R14 and requires instructor clarification only if it is mandatory in addition to the stated minimum of three.
+Each academic module needs its own run instructions and evidence. Week 4 module owners and submission format are pending confirmation. [University compliance matrix](university-compliance-matrix.md) · [Core API](../../apps/api/core/README.md)
```

### 16. 5. Technology Decisions and Alternatives, including new 5.1 and 5.2

Keep the existing product stack, scope the lab and explain the pending Next.js implementation proposal and verification criteria. See matrix All Unit 1 and Unit 2 rows. The baseline anchor is **5. Technology Decisions and Alternatives**.

```diff
@@ -274,2 +292,2 @@ The following selections define the **recommended working architecture**. They f
-| A-02 | React + TypeScript + Vite | Required React frontend; typed contracts and lightweight build. |
-| A-03 | React Module Federation + one UI kit | Real microfrontend boundaries without independent visual systems. |
+| A-02 | React + TypeScript + Vite with Capacitor and Tauri clients | Existing product stack. Demonstrate the academic React ecosystem separately from framework adoption decisions, with product integration tracked by route. |
+| A-03 | React Module Federation proposal and `@skillcheck/ui` for shared UI | Federation still requires ratification and integration evidence. Use the product UI contract. Keep Chakra UI and Material UI scoped to the lab. |
```

### 17. 5. Technology Decisions and Alternatives, including new 5.1 and 5.2

Keep the existing product stack, scope the lab and explain the pending Next.js implementation proposal and verification criteria. See matrix All Unit 1 and Unit 2 rows. The baseline anchor is **5. Technology Decisions and Alternatives**.

```diff
@@ -292 +310,26 @@ The following selections define the **recommended working architecture**. They f
-**Optional rendering architecture (OPT-01):** Defer Next.js adoption. React handles CSR for authenticated views and Astro delivers static/server-rendered public pages as required. Do **not** claim the optional four-mode Next.js requirement is achieved unless all SSR, SSG, ISR and CSR behaviors are explicitly demonstrated and verified.
+## 5.1 React ecosystem and design system
+
+| Technology | Delivery requirement and current evidence |
+|---|---|
+| TanStack Query | Demonstrate at least two queries and one mutation with loading/error states and cache invalidation. The baseline product catalog uses direct fetch and React state. |
+| Tailwind CSS | Demonstrate substantial utility use and responsive styles. WP-114 exports a Tailwind CSS v4 token adapter. The product app still needs the toolchain and utility integration. |
+| Zustand | Demonstrate a global store shared across components. The reference label “Condition” is reconciled to the intended technology in the matrix. Keep session tokens in memory. |
+| React Hook Form | Implement two validated forms. WP-115 control refs and events support future integration. |
+| Formik | Implement an additional form and compare the two approaches using equivalent validation and feedback scenarios. WP-115 documents compatible control usage. |
+| Chakra UI and Material UI | WP-116 provides runnable, customized routes and measured build and browser results in `apps/ui-labs`. Keep their dependencies isolated. Product adoption requires an approved decision. |
+
+`@skillcheck/ui` is the product's shared library. Its WP-114/WP-115 artifacts and the comparative lab are implemented. The application shell still needs WP-99 integration. The isolated form validates synthetic input and demonstrates component behavior. Separate evidence is required for the academic form counts and product flows. [Web manifest](../../apps/web/package.json) · [Shared UI](../../packages/ui/README.md) · [Lab manifest](../../apps/ui-labs/package.json) · [WP-116 comparison](../frontend/ui-kits-comparison.md)
+
+## 5.2 University rendering strategy (OPT-01)
+
+Demonstrate **SSR, SSG, ISR, CSR and Jamstack with Next.js** for the university delivery. The proposed path is a separate Next.js lab, subject to architecture-owner acceptance. Retain Vite for the React product, Capacitor for mobile, Tauri for desktop and the existing Astro working plan for public content. Product-side Vite CSR does not satisfy the Next.js demonstration by itself. WP-108 is the architecture follow-up. The assigned branch exists, but `docs/architecture/rendering-strategy.md` is absent from the audited baseline. Publish the proposal and obtain a recorded decision before adopting it.
+
+| Mode | What to demonstrate | Verification |
+|---|---|---|
+| SSR | Request-time server rendering using dynamic server data in App Router. In Pages Router, `getServerSideProps` runs per request. | Fetch raw HTML twice with distinct request inputs and confirm server-generated content before hydration. |
+| SSG | Generate HTML at build time using static inputs. App Router can pre-render routes, including parameter sets supplied by `generateStaticParams`. Pages Router uses `getStaticProps` and may use `getStaticPaths`. | Archive build output and serve the static response with the source API stopped. |
+| ISR | Serve generated content and refresh after configured time- or event-based revalidation. App Router supports route/data revalidation. Pages Router supports `revalidate` with `getStaticProps`. | Change source data after build, inspect pre- and post-revalidation responses, and show refresh without rebuild. |
+| CSR | A client component or page queries data in the browser, updating the hydrated UI. Both routers can use client fetch. App Router's client boundary alone does not establish browser-only data fetching. | Record network and UI traces for loading, error and success and explain behavior before JavaScript executes. |
+| Jamstack | Build and distribute a static presentation independently from its API. Explain content updates and which standalone rendering demonstrations require a runtime. | Show independent build and API startup, stale/updated content behavior and the trade-offs of decoupled delivery. |
+
+Document which router is used in each demo, the corresponding APIs in the other router, and when the data or HTML can change. [Next.js App Router ISR](https://nextjs.org/docs/app/guides/incremental-static-regeneration) · [Next.js Pages Router rendering](https://nextjs.org/docs/pages/building-your-application/rendering)
```

### 18. 7.1 Speech evaluation pipeline

Replace the historical upload-intent flow with source-backed REST and evaluation behavior. Separate real provider design from the synthetic adapter. See matrix U3-REST, U3-WS, U5-AI. The baseline anchor is **7.1 Speech evaluation pipeline**.

```diff
@@ -311,8 +354,6 @@ The following selections define the **recommended working architecture**. They f
-1. Client records audio and requests an upload intent from the authenticated Spring API.
-2. Server validates media type, duration, size and entitlement; private object storage receives the file.
-3. A job is created with a unique attempt ID and a retry-safe idempotency key.
-4. STT adapter transcribes the content and returns language, segments and confidence signals when supported. Recommended pilot provider: OpenAI `gpt-4o-mini-transcribe`; local Whisper-family inference is the zero-API-cost development fallback, subject to hardware availability.
-5. The rules engine calculates exact media duration, word count and context-reviewed filler occurrences; it does not depend on a model to perform arithmetic.
-6. A structured LLM prompt assesses the main idea, example and closing from transcript evidence. It must output only rubric fields and evidence spans, with model, prompt and rubric versions recorded.
-7. The scoring service validates the component bounds, computes `0.30D + 0.40F + 0.30C`, assigns the rank and saves the attempt.
-8. Learning-path service uses the user's weak criteria and approved RAG evidence to propose the next practical exercise; status is pushed through WebSocket and remains retrievable through REST.
+1. The authenticated client creates or recovers an attempt through `POST /api/v1/attempts` with a UUID `Idempotency-Key`.
+2. The client sends multipart `PUT /api/v1/attempts/{id}/audio`. WP-96 checks ownership, upload limits and media consistency and stores audio privately with the local adapter. After commit, the service signals evaluation.
+3. WP-97 progresses from `UPLOADED` to `PROCESSING`, then `SCORED`, `REVIEW_REQUIRED` or `FAILED`. The current STT adapter supplies synthetic transcripts and the clarity adapter applies deterministic rules. Calculated scores and ranks are backend-owned.
+4. WP-98 publishes status to eligible process-local WebSocket sessions. Clients can read the current owned status through REST. The full results DTO remains a separate contract.
+
+**Target provider behavior.** Use a provider adapter that processes consented media and reports its method and confidence. The recommended pilot STT provider is OpenAI `gpt-4o-mini-transcribe`. Local Whisper-family inference is a proposed development fallback, subject to hardware and approval. Use verified media duration and context-reviewed fillers. For model-based clarity, require evidence spans and versioned prompt/rubric fields. Section 7.2 describes the proposed evidence-grounded learning path.
```

### 19. 7.1 Speech evaluation pipeline

Replace the historical upload-intent flow with source-backed REST and evaluation behavior. Separate real provider design from the synthetic adapter. See matrix U3-REST, U3-WS, U5-AI. The baseline anchor is **7.1 Speech evaluation pipeline**.

```diff
@@ -320 +361 @@ The following selections define the **recommended working architecture**. They f
-**Cost policy.** A hosted STT/LLM endpoint is not assumed free. Apply explicit per-user rate limits and a monthly service budget ceiling of USD 0 before any API key is enabled. A teacher-provided or promotional credit may fund limited evaluation only after approval. Any local fallback must preserve the same API schema and clearly identify the inference method in results.
+**Cost policy.** Establish per-user limits and a USD 0 pre-approval monthly service budget. A teacher-provided or promotional credit may fund limited evaluation after approval. Identify the processing method in results and preserve consistent API semantics across adapters.
```

### 20. 10.1 Team approval register

Check the accepted ADR-0001 file and record missing ADRs without approval claims. See matrix Unit 2, MON-02, MON-03, MON-07. The baseline anchor is **10.1 Team approval register**.

```diff
@@ -404 +445 @@ Alerts cover failed analysis jobs, elevated error rates, gateway 5xx, failed web
-**ADR identifier convention:** decision identifiers use four digits (`ADR-0001`, `ADR-0002`, …). Only `ADR-0001` currently has a versioned file in `docs/decisions/`; the remaining identifiers are reserved for decisions still pending ratification. A row in this register is **not** evidence of approval, and a reserved identifier must not be treated as an approved decision.
+**ADR availability.** Use four digits for decision identifiers. [ADR-0001](../decisions/ADR-0001-proposed-architecture-and-workflow.md) records the accepted collaboration agreement. ADR-0003 through ADR-0007 were checked and have no versioned files at the baseline. They remain pending architecture deliverables. The other reserved entries also await a versioned decision. Proposed selections, published source and ratified decisions must each be recorded with their own evidence.
```

### 21. 10.2 Clarifications, assumptions and delivery risks

Resolve the academic scope portion of EXT-02. Preserve instructor and architecture decisions and the roster exception. See matrix All Unit 2 and Unit 3 rows, U5-A11Y. The baseline anchor is **10.2 Clarifications, assumptions and delivery risks**.

```diff
@@ -411 +452,4 @@ Alerts cover failed analysis jobs, elevated error rates, gateway 5xx, failed web
-| EXT-02 | Whether SOAP and named security products are individually mandated | Confirm with instructor; design already covers 3 methods and all named security categories |
+| EXT-02 | Academic communication scope clarified from the reference copy. Instructor-specific evidence and named security-product acceptance remain open. | Cover all six mechanisms listed in Section 4.3. Product Owner / instructor confirm the reference and submission expectations, including named products under R05. |
+| EXT-03 | Reference assignment limits groups to four students. The supplied WP-118 Jira context reports five. | The repository records five Sprint 2 owners in the [root README](../../README.md) and [ADR-0001](../decisions/ADR-0001-proposed-architecture-and-workflow.md) refers to five contributors. The Product Owner / Scrum Master must confirm the current enrolled roster and obtain written instructor confirmation or an exception. No such approval was found. |
+| EXT-04 | Academic Next.js lab and Week 4 module ownership | Architecture owner / Product Owner confirm the proposed rendering path, publish the WP-108 decision artifact and assign module owners. |
+| EXT-05 | Product and accessibility evidence on target platforms | Frontend and QA leads coordinate product integration and manual assistive-technology and Android/Windows WebView checks. See Sections 3.4 and 13. |
```

### 22. 11. Working Contract for Every Contributor and AI Agent

Align the working contract with the revised academic rendering scope. See matrix U2-SSR through U2-JAMSTACK. The baseline anchor is **11. Working Contract for Every Contributor and AI Agent**.

```diff
@@ -429 +473 @@ Alerts cover failed analysis jobs, elevated error rates, gateway 5xx, failed web
-5. Use the team-supplied SDD/ODD expansions — **Spec-Driven Development** and **Organic Driven Development** — and document practical specification, test and iteration evidence; never convert optional Next.js-style rendering requirements into mandatory scope.
+5. Use the team-supplied SDD/ODD expansions — **Spec-Driven Development** and **Organic Driven Development** — and document practical specification, test and iteration evidence. Track mandatory university rendering evidence separately from the product framework decisions in Section 5.
```

### 23. 13. Delivery update — Sprint 3 reconciliation, including 13.1–13.3

Record the source baseline, handoff and contract differences observed against Sprint 1 and WP-117. See matrix RF-01 through RF-10, Unit 3, MON-01 through MON-07, U5-A11Y, U5-AI. The baseline anchor is **13. Delivery update — 02 December 2026**.

```diff
@@ -512 +556,3 @@ This tree is the **single authoritative folder model**; Section 4.2 maps archite
-# 13. Delivery update — 02 December 2026
+# 13. Delivery update — Sprint 3 reconciliation
+
+## 13.1 Baseline and shipped scope
```

### 24. 13. Delivery update — Sprint 3 reconciliation, including 13.1–13.3

Record the source baseline, handoff and contract differences observed against Sprint 1 and WP-117. See matrix RF-01 through RF-10, Unit 3, MON-01 through MON-07, U5-A11Y, U5-AI. The baseline anchor is **13. Delivery update — 02 December 2026**.

```diff
@@ -514 +560,71 @@ This tree is the **single authoritative folder model**; Section 4.2 maps archite
-Master requirements R01–R26 and the original requirement text remain unchanged. Sprint 2 is the first implementation increment: web, Android/Capacitor and desktop/Tauri clients, Spring Cloud Gateway, Nginx round-robin load balancing across two Spring Boot replicas, PostgreSQL, Docker Compose, versioned Docker Hub images, and approved AWS Academy EC2 QA. DEV uses local or isolated integration, QA uses the approved EC2 ingress, and PROD requires an instructor-approved release. Identity, federation and Redis are deferred until the demonstration gate passes. Local load balancing is not production high availability evidence, and the AWS ALB target remains. Jira epic WP-87 tracks SkillCheck; WP-88 tracks the independent academic prototype. Confluence remains authoritative for requirements; this file is the versioned repository snapshot. See `docs/workflow/GIT_WORKFLOW.md` and `docs/workflow/QA_RUNBOOK.md` for the operational procedure.
+WP-118 audits `origin/develop` at `b5a0b740693b91db097cca47ca3bfe18c188ed63`. The 02 December 2026 Sprint 2 record describes the Vite Web, Android/Capacitor and Windows/Tauri catalog shells, Spring Gateway, Nginx round-robin routing to two Core replicas, PostgreSQL, Docker Compose, Docker Hub and approved AWS Academy EC2 QA. Its environment gates still apply. DEV uses local or isolated integration, QA uses approved ingress, and PROD requires instructor authorization. AWS ALB and production high availability remain target architecture. WP-87 tracks SkillCheck and WP-88 tracks the independent academic prototype. [Git workflow](../workflow/GIT_WORKFLOW.md) · [QA runbook](../workflow/QA_RUNBOOK.md)
+
+| Sprint 3 issue | Evidence at the audit baseline | Integration still due |
+|---|---|---|
+| WP-94 | Keycloak/JWT security, current user and persisted preferences; role and plan fields | Client OIDC/PKCE, expiration, logout and live session verification |
+| WP-95 | Three legacy ES challenges; search, detail and ADMIN CRUD backed by PostgreSQL | Product catalog and admin UI, OpenAPI corrections below |
+| WP-96 | Owned, paginated attempts; UUID-keyed creation, multipart upload, detail and expiry job. Migration V5 is present. | Recovery, retention controls, deployment storage and product capture/results integration |
+| WP-97 | Evaluation transitions, deterministic scoring/clarity, backend rank, synthetic STT and score persistence | Scoring precision ratification, real provider evidence and results transport |
+| WP-98 | Summary repositories/controllers, Core WebSocket endpoint and signed test billing webhook | Ingress, cross-replica events, dashboards and approved Checkout initiation |
+| WP-114 to WP-116 | Shared tokens and theme, 13 components plus ToastRegion, independent working Chakra/MUI lab and measured comparative evidence | WP-99 package adoption and end-to-end product accessibility |
+| WP-117 | 33 scenarios, seven UX areas, 185 ES/EN keys per locale, 25 bilingual tips and shared RankMapper | Consumer integration and promotion of approved contract changes into authoritative specs |
+| WP-99 to WP-103 | Product routes and state behavior are specified. Legacy web catalog is implemented. | Authenticate users, adopt the shared shell, capture/upload audio, present results/history, and integrate administration and dashboard |
+
+Business API paths use the `/api/v1` prefix. The WebSocket contract uses `/ws/attempts`. Backend integration means the sources are merged at the audit SHA. WP-117 scenario statuses refer to their earlier baseline. Use this register for changes since that audit. [Core API][s3-core] · [OpenAPI][s3-api] · [WP-117 acceptance][s3-ac] · [WP-117 UX](../product/ux-specs-sprint-3.md) · [WP-116 comparison](../frontend/ui-kits-comparison.md)
+
+## 13.2 Contract discrepancy register
+
+“Resolved” means the historical ambiguity is reconciled to an observable contract. “Pending” means implementation or verification remains. “Requires ratification” identifies a decision needed before adopting a contract or trade-off.
+
+| ID | Historical requirement or expectation | Current implementation | Evidence | Remaining risk | Proposed resolution | Related issue | Status |
+|---|---|---|---|---|---|---|---|
+| S3-01 | Pre-signed upload intents and direct object upload in Sprint 1 | `POST /api/v1/attempts` with UUID key, then `PUT /api/v1/attempts/{id}/audio` multipart using `file` and `durationMs`. Core uses private local storage. | [Historical flow][s3-history], [Attempt controller][s3-attempt-controller], [Attempt service][s3-attempt], [OpenAPI][s3-api] | Client may assume a signed URL or shared cloud storage. | Consume the current REST contract in capture/submission. Track shared storage separately. | WP-96, WP-102 | resolved |
+| S3-02 | `COMPLETED` and extra intermediate/failure states in Sprint 1 | `CREATED → UPLOADED → PROCESSING → SCORED / REVIEW_REQUIRED / FAILED`. Expiry detaches media and preserves the lifecycle enum value. | [Historical flow][s3-history], [AttemptStatus][s3-state], [Attempt service][s3-attempt], [EvaluationService][s3-evaluate] | Client may confuse offline, upload progress or expiry with domain state. | Translate the six server values and model transient UX separately. | WP-96, WP-97, WP-102 | resolved |
+| S3-03 | OpenAPI challenge IDs use UUID formats. | Seeded challenge IDs are strings and the Core accepts them throughout challenge and attempt flows. Attempt IDs remain UUIDs. | [Seed migration][s3-seed], [Challenge service][s3-challenge], [Attempt service][s3-attempt], [OpenAPI][s3-api] | Generated clients may reject legacy catalog IDs in paths, filters or request/response DTOs. | Align all challenge ID fields consistently and add a generated-client legacy-ID test. | WP-95, WP-96 | pending |
+| S3-04 | WP-117 and request DTO comments describe optional creation ID. | The create service requires a nonblank client-supplied slug of 3–64 lowercase letters, digits or hyphens. Updates use the path ID. OpenAPI omits the body ID. | [WP-117 acceptance][s3-ac], [ChallengeRequest][s3-ch-request], [Challenge service][s3-challenge], [OpenAPI][s3-api] | Admin creates built from OpenAPI can fail with 400. DTO documentation and runtime differ. | Ratify required caller-supplied slug versus server generation, then align create/update schemas, docs and tests. | WP-95, WP-103 | requires ratification |
+| S3-05 | A duplicate challenge ID should produce HTTP 409. | Core checks the ID and maps `DuplicateChallengeException` to 409. POST OpenAPI omits 409. | [Challenge service][s3-challenge], [Error mapping][s3-errors], [OpenAPI][s3-api] | Generated consumers may lack actionable conflict feedback. Concurrent create behavior lacks evidence here. | Document 409 and verify duplicate responses, including concurrency before claiming a race-safe contract. | WP-95, WP-103 | pending |
+| S3-06 | Recover after network failure without a duplicate attempt or upload outcome. | Creation returns 201 and per-user key replay returns 200 with the original attempt even for a different nonblank challenge ID. Upload accepts `CREATED` only. A replay after a successful transition receives 400. | [Attempt service][s3-attempt], [Attempt controller][s3-attempt-controller], [Error mapping][s3-errors] | Lost responses and overlapping uploads can leave ambiguous state. Upload replay and storage/DB atomicity are separate from create idempotency. | Use a new key for a new creation payload, poll owned detail after timeout, and test lost responses and concurrent uploads before promising safe replay. | WP-96, WP-102 | pending |
+| S3-07 | Stripe test Checkout initiation and verified subscription status under FR-09. | `POST /api/v1/webhooks/billing` accepts signed test events with `X-SkillCheck-Signature` and uses `data.userId` for completed Checkout events. It deduplicates event IDs. No Checkout initiation endpoint or native Stripe event adapter is present at baseline. | [Core API][s3-core], [OpenAPI][s3-api], [WP-117 acceptance][s3-ac] | A UI could call a nonexistent route or treat a redirect as a verified entitlement. | Confirm a supported start contract and native Stripe signature, payload and user-binding adapter. Read entitlement from the backend after a valid event. | WP-98, WP-101; initiation ticket TBD | requires ratification |
+| S3-08 | English practice requires `DEMO_PREMIUM`. | Plans are available in profile/billing. Catalog reads are public; attempt creation checks active challenge and derives language without a plan check. | [Core security][s3-security], [Core API][s3-core], [Attempt service][s3-attempt] | Client gate alone allows direct EN attempts by FREE users. | Agree API denial semantics and enforce entitlement server-side for new EN attempts. Verify FREE and DEMO_PREMIUM cases. | WP-94, WP-96, WP-99, WP-101 | pending |
+| S3-09 | Audio retention from account choices plus download/delete rights. | Preferences store 1–30 days with default 7. WP-96 sets `expiresAt` at attempt creation using a service retention setting, default 7. An hourly job deletes expired audio, clears the object key and preserves attempt metadata/score. Detail returns `expiresAt` without the key. No learner download/delete API is exposed. | [Core API][s3-core], [Attempt service][s3-attempt], [Retention job][s3-retention], [Core config][s3-config], [Local storage adapter][s3-storage], [Compose][s3-compose], [Attempt response][s3-response], [OpenAPI][s3-api] | The config comment promises earlier expiry after a preference change, but expiry is fixed when the attempt is created. Compose Core replicas have separate local storage. A job on the replica without the file can clear the shared database key after a no-op delete, leaving audio on the upload replica. This risk is derived from source. | Agree preference-change policy and authorized download/delete contracts. Prove that uploading on one replica and expiring from another removes both the file and database reference. | WP-94, WP-96, WP-101; rights contract TBD | pending |
+| S3-10 | Aggregate continuous D/F/C values and round the final weighted result half up. | Java uses integer-rounded duration, filler and clarity components, then rounds the clamped 30/40/30 total. | [EvaluationService][s3-evaluate], [Scorer source][s3-scoring], [WP-117 acceptance][s3-ac] | Boundary scores and ranks can differ from a final-only computation. | Have Product Owner and evaluation owner ratify precision with discriminating fixtures. Clients display persisted totals and do not recalculate. | WP-97, WP-117 | requires ratification |
+| S3-11 | Transcribe consented audio and assess clarity from actual speech. | `FakeSpeechToTextAdapter` supplies fixed language-specific transcripts. Clarity is deterministic. Review/failure gates are coded and tests use synthetic inputs. | [STT adapter][s3-stt], [EvaluationService][s3-evaluate], [Core API][s3-core] | Synthetic outputs cannot support provider quality, pronunciation or production AI claims. | Label demos, integrate an approved provider, and record consented ES/EN evidence, uncertainty, error and latency checks. | WP-97; provider ticket TBD | pending |
+| S3-12 | Clients receive `/ws/attempts` through public ingress. | Core registers the path. Gateway and the Nginx API forwarding locations cover `/api/v1/` only. | [Core API][s3-core], [Gateway config][s3-gateway], [Nginx configs][s3-nginx] | An upgrade through product ingress may never reach Core. | Add and verify explicit WebSocket forwarding. Test authenticated upgrade and polling fallback. | WP-91, WP-98, WP-102 | pending |
+| S3-13 | Any Core replica can deliver an attempt update to the connected learner. | Handler session state and publisher events are process-local. | [Realtime source][s3-realtime], [Compose][s3-compose] | A socket on another replica can miss the event. | Select shared fan-out or an approved delivery strategy, and test split-replica delivery, reconnect and polling convergence. | WP-98; architecture follow-up TBD | pending |
+| S3-14 | WP-99 adopts shared SkillCheck UI in the product. | UI package and comparative lab are merged. Web manifest contains React only at runtime and the legacy catalog uses its local components/styles. | [Web manifest][s3-web], [Shared UI][s3-ui], [Lab manifest][s3-lab] | Lab behavior may be mistaken for actual product integration. | Wire package CSS, tokens, theme startup and components into WP-99, then exercise product routes. | WP-99, WP-114–WP-116 | pending |
+| S3-15 | Accessible and equivalent recording, results and core flows on Web, Android and Windows. | WP-116 records isolated Chromium width, keyboard, contrast and axe evidence. WP-117 specifies product QA. Manual reader/native workflow proof is pending. | [Lab report](../frontend/ui-kits-comparison.md), [Product UX](../product/ux-specs-sprint-3.md) | Keyboard or permission behavior can differ in WebViews and with assistive technology. | Run product workflows with keyboard, NVDA, JAWS and VoiceOver, and with Android Capacitor WebView and Windows WebView2/Tauri. Record versions, conditions and results. | WP-99–WP-103, WP-116, WP-117 | pending |
+| S3-16 | Results show transcript, components, score, rank and feedback to the owner. | WP-97 persists scoring output. WP-96 detail returns metadata/status only. OpenAPI advertises an optional score object and omits the implementation's `updatedAt` and `expiresAt` fields. | [EvaluationService][s3-evaluate], [Attempt response][s3-response], [OpenAPI][s3-api] | A `SCORED` response may still lack product results data for WP-102. | Ratify an owner-scoped result representation, including expiry behavior and `REVIEW_REQUIRED` without a score. Test redaction and cross-user rejection. | WP-96, WP-97, WP-102 | pending |
+| S3-17 | Upgrade existing Sprint 3 data while preserving attempt and score integrity. | WP-96 added V5 after V6/V7 had merged. V6 creates the score-to-attempt foreign key only if the attempts table already exists. Repository Flyway config does not enable out-of-order migration. | [V5 attempts][s3-v5], [V6 scores][s3-v6], [Core config][s3-config] | A database already at V6/V7 may reject or skip V5, and a later V5 application would not re-run the V6 foreign-key block. This upgrade path has no executed evidence in this audit. | Test a clean migration and a representative V6/V7 upgrade. Agree a forward migration and verify table presence, foreign-key integrity and existing records before promotion. | WP-96, WP-97, WP-98; migration follow-up TBD | pending |
+
+## 13.3 Evidence and synchronization
+
+Use the [university compliance matrix](university-compliance-matrix.md) for academic traceability and the [Confluence change package](CHANGES_FOR_CONFLUENCE.md) for exact text to synchronize. Confluence remains authoritative for the requirements. Coordinate publication and ratification through the designated owners. Treat the Sprint 1 architecture documents and WP-117 status statements as historical snapshots. QA evidence must identify the revision, environment, inputs, expected outputs and executed result.
+
+[s3-ac]: ../product/acceptance-criteria-sprint-3.md
+[s3-api]: ../api/openapi.json
+[s3-attempt]: ../../apps/api/core/src/main/java/ec/edu/uce/skillcheck/core/attempt/application/AttemptService.java
+[s3-attempt-controller]: ../../apps/api/core/src/main/java/ec/edu/uce/skillcheck/core/attempt/adapter/in/web/AttemptController.java
+[s3-ch-request]: ../../apps/api/core/src/main/java/ec/edu/uce/skillcheck/core/challenge/ChallengeRequest.java
+[s3-challenge]: ../../apps/api/core/src/main/java/ec/edu/uce/skillcheck/core/challenge/ChallengeService.java
+[s3-compose]: ../../infra/compose.yaml
+[s3-config]: ../../apps/api/core/src/main/resources/application.yml
+[s3-core]: ../../apps/api/core/README.md
+[s3-errors]: ../../apps/api/core/src/main/java/ec/edu/uce/skillcheck/core/error/GlobalExceptionHandler.java
+[s3-evaluate]: ../../apps/api/core/src/main/java/ec/edu/uce/skillcheck/core/evaluation/application/EvaluationService.java
+[s3-gateway]: ../../apps/api/gateway/src/main/resources/application.yml
+[s3-history]: ../sprint-1/WP-20_System_Architecture_and_Flow_Diagrams.md
+[s3-lab]: ../../apps/ui-labs/package.json
+[s3-nginx]: ../../infra/nginx
+[s3-realtime]: ../../apps/api/core/src/main/java/ec/edu/uce/skillcheck/core/realtime
+[s3-response]: ../../apps/api/core/src/main/java/ec/edu/uce/skillcheck/core/attempt/adapter/in/web/AttemptResponse.java
+[s3-retention]: ../../apps/api/core/src/main/java/ec/edu/uce/skillcheck/core/attempt/application/AudioRetentionJob.java
+[s3-scoring]: ../../apps/api/core/src/main/java/ec/edu/uce/skillcheck/core/evaluation/domain
+[s3-security]: ../../apps/api/core/src/main/java/ec/edu/uce/skillcheck/core/security/SecurityConfig.java
+[s3-seed]: ../../apps/api/core/src/main/resources/db/migration/V2__seed_challenges.sql
+[s3-state]: ../../apps/api/core/src/main/java/ec/edu/uce/skillcheck/core/attempt/domain/AttemptStatus.java
+[s3-storage]: ../../apps/api/core/src/main/java/ec/edu/uce/skillcheck/core/attempt/adapter/out/storage/LocalAudioStorageAdapter.java
+[s3-stt]: ../../apps/api/core/src/main/java/ec/edu/uce/skillcheck/core/evaluation/adapter/out/stt/FakeSpeechToTextAdapter.java
+[s3-ui]: ../../packages/ui/README.md
+[s3-v5]: ../../apps/api/core/src/main/resources/db/migration/V5__create_attempts_table.sql
+[s3-v6]: ../../apps/api/core/src/main/resources/db/migration/V6__create_scores_table.sql
+[s3-web]: ../../apps/web/package.json
```
