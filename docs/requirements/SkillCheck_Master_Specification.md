---
title: "SKILLCHECK | MASTER PROJECT SPECIFICATION"
subtitle: "Improvement and Discovery of Soft Skills"
author: "SkillCheck Project Team"
date: "26 November 2026"
version: "1.0-RC1 — Foundational team baseline for ratification"
---

# SKILLCHECK

## Master Product & Technical Specification

**Improvement and Discovery of Soft Skills**  
**Version:** 1.0-RC1 | **Date:** 26 November 2026  
**Document role:** Single shared foundation for product, architecture, implementation and development agents.  
**Governing rule:** R01–R26 govern the product. The university delivery also requires the academic evidence described in Sections 1.2–1.3 and tracked in the compliance matrix.

**Decision state:** Product scope is stakeholder-defined. Technical selections in the architecture are the team's **recommended working baseline**, subject to formal team ratification. Section 13 records implementation evidence and outstanding verification at the audited baseline.

> **Single-source-of-truth policy.** This specification is self-contained. Every contributor and AI agent must read Section 1 before proposing code, infrastructure, data structures, diagrams or features. No external presentation or requirements attachment is needed to understand the mandatory scope. Where technical choices remain unratified, apply the recommended working baseline for planning and seek approval before implementing irreversible choices.

# 1. Binding Project Requirements

The following **26 requirements are mandatory** for SkillCheck. Their descriptions are reproduced **verbatim**, preserving their spelling, punctuation and spacing. The internal IDs R01–R26 enable traceability throughout this same specification; they do not change the content. The columns QA and PROD reproduce the marked evaluation environments. An `x` is a required-environment designation, **not evidence that implementation or testing has passed**.

## 1.1 Mandatory requirements (verbatim)

| ID | Exact requirement text | QA | PROD |
|---|---|:---:|:---:|
| **R01** | `Mono Repo` | x | x |
| **R02** | `Language programing and framework. 1 // Backend - Java Spring Boot. /// 1 Frontend ReactJs  Web` | x | x |
| **R03** | `Multiplatform // Web- Mobil - Desktop - Roles or permissions` | x | x |
| **R04** | `Microfrontends` | x | x |
| **R05** | `Segurity ----Cloudflare / KeyCloak / CORS` | x | x |
| **R06** | `Use AWS and any PAAS such --- Contenfull - Strapi- Supabase , etc` | x | x |
| **R07** | `Payment Gateway // stripe, paypal` | x | x |
| **R08** | `Testing ---Load Testing- Unit Testing. - Functional Testing - E2E - FrontEnd - BackEnd into CI/CD. /// Githubactions` | x | x |
| **R09** | `Docker- DockerHub` | x | x |
| **R10** | `Design Principles - at least 4 such as … SOLID - DRY - KISS -YAGNI - Encapsulation -Cohesion - Low Cupling - GRASP` | x | x |
| **R11** | `DataBase --  at least 4 DB and one must be cache and another one document.` | x | x |
| **R12** | `ApiGateway` | x | x |
| **R13** | `Load Balancer` | x | x |
| **R14** | `Methods of comunications - at least  3 include Restapi ----, SOAP, Restapi ,  - GRPC -  Webhooks, websocket Graphql ` | x | x |
| **R15** | `Architectures at least 2 -- MVC - MVVC -Hexagonal -  ` | x | x |
| **R16** | `Monitory - alerting -- sentry.io -- Site 24-7 ` | x | x |
| **R17** | `High availability` | x | x |
| **R18** | `Good documation such as Swagger, conventional commit, PR,readmes etc` | x | x |
| **R19** | `Use LLM or VLM ` | x | x |
| **R20** | `N8N ` | x | x |
| **R21** | `RAG` | x | x |
| **R22** | `Astro` | x | x |
| **R23** | `SDD , ODD` | x | x |
| **R24** | `WebAsembly` | x | x |
| **R25** | `Embeddings architecture` | x | x |
| **R26** | `Implement OWASP ` | x | x |

## 1.2 Historical rendering requirement (verbatim)

The historical label and entry below are retained for traceability. The university assignment requires evidence of SSR, SSG, ISR, CSR and Jamstack with Next.js. Section 5 distinguishes that obligation from product framework adoption.

| ID | Exact historical requirement text | QA | PROD |
|---|---|:---:|:---:|
| **OPT-01** | `Implement SSR, SSG, ISR, and CSR when needed.  Using a framework like nextjs ` | x | x |

## 1.3 Requirement interpretation and acceptance rules

- **Scope lock:** R01–R26 are mandatory features or engineering constraints. They must not be dropped because a different stack is easier. If an ambiguity remains, record the risk and implement all unambiguous portions.
- **Explicit technology requirements:** R02 specifies Java Spring Boot and ReactJS; R06 requires AWS **and** a PaaS; R09 names Docker and Docker Hub. The solution architecture below includes all of them.
- **Minimum quantities:** R03 covers web, mobile and desktop with roles/permissions; R08 lists load, unit, functional and E2E test types across frontend/backend with GitHub Actions; R10 requires four or more design principles; R11 at least four databases including cache and document; R14 at least three communications; R15 at least two architectures.
- **Academic communication scope:** R14 sets a minimum of three methods for SkillCheck. The university reference requires individual evidence of REST, WebSocket, Webhook, GraphQL, gRPC and SOAP. The first three are core product mechanisms. GraphQL, gRPC and SOAP are planned as independent Week 4 demonstrations. See Section 4.3 and the [university compliance matrix](university-compliance-matrix.md).
- **Named controls and terminology:** R05 names Cloudflare, Keycloak and CORS. The working baseline includes all three in the design. Instructor expectations for individually named security products remain open under EXT-02. R23 states `SDD , ODD`. The team supplied the expansions **Spec-Driven Development** and **Organic Driven Development** on 02 December 2026. Document specification, tests and feedback-driven iterations, then confirm instructor acceptance.
- **Evidence rule:** Design coverage does not mean implementation, QA or production completion. Evidence must exist for each relevant environment before claiming a requirement is delivered.

## 1.4 Mandatory requirement-to-design matrix

The table maps every requirement to a specific architecture component, implementation mechanism or unresolved acceptance condition. It is internal to this document; no other file is required.

| ID | Requirement | Required design / evidence | Technical area |
|---|---|---|---|
| R01 | Monorepo | One repository; pnpm workspaces + Maven multi-module | Architecture & platform |
| R02 | Java Spring Boot + React | Spring API and React web microfrontends | Architecture & platform |
| R03 | Web, mobile, desktop; permissions | React web + Capacitor + Tauri, USER/ADMIN | Client architecture & security |
| R04 | Microfrontends | Module Federation; bounded challenge/progress/admin modules | Architecture & platform |
| R05 | Cloudflare / Keycloak / CORS | Edge protection, OIDC authority, strict CORS | Security engineering |
| R06 | AWS + PaaS | AWS application tier, Supabase PostgreSQL/storage | Architecture & platform |
| R07 | Payment gateway | Stripe Checkout test-only, signed webhook | Architecture & platform |
| R08 | Testing and GitHub Actions | JUnit, Vitest, Playwright, k6; FE/BE gates | Platform engineering |
| R09 | Docker + Docker Hub | Image pipeline, versioned tagging, Compose and registry | Platform engineering |
| R10 | >=4 design principles | SOLID, DRY, KISS, low coupling and code evidence | Architecture & platform |
| R11 | >=4 databases incl. cache/document | PostgreSQL, Redis, MongoDB, Qdrant | Architecture & platform |
| R12 | API Gateway | Spring Cloud Gateway | Architecture & platform |
| R13 | Load balancer | AWS ALB PROD target; multi-replica local demo | System architecture |
| R14 | >=3 communications | REST, WebSocket and signed webhooks | System architecture |
| R15 | >=2 architectures | Hexagonal backend + MVVM frontend (+ Spring MVC adapter) | Architecture & platform |
| R16 | Monitoring and alerting | Errors, latency, storage, AI budget, signed events | Platform & security engineering |
| R17 | High availability | Target multi-AZ design and failover tests; funded target | Architecture & platform |
| R18 | Documentation process | OpenAPI, README, ADR, conventional commits, PR | Platform engineering |
| R19 | LLM or VLM | Structured clarity and coaching via provider adapter | AI & automation |
| R20 | n8n | Consent-filtered weekly practice reminder/report workflow | AI & automation |
| R21 | RAG | ACL-safe curated and user-private retrieval | AI & automation |
| R22 | Astro | Landing page and public documentation | Architecture & platform |
| R23 | SDD, ODD | Spec-Driven Development and Organic Driven Development (team-supplied); specification, tests and documented iteration evidence; instructor acceptance pending | Project governance / instructor clarification |
| R24 | WebAssembly | Rust/WASM waveform and silence feature extraction | Architecture & platform |
| R25 | Embeddings architecture | Versioned embeddings stored in Qdrant, deletion lifecycle | AI & automation |
| R26 | OWASP | OWASP Top 10 2025 + ASVS 5.0 control mapping | Security engineering |
| OPT-01 | University rendering evidence | Next.js SSR, SSG, ISR, CSR and Jamstack are mandatory academic demonstrations. Implementation and verification are pending. | Architecture and platform engineering |

**Coverage status:** The matrix describes planned design/evidence. None of the QA/PROD marks or described components proves a feature has been implemented, deployed, or validated.

# 2. Product Definition

## 2.1 Business objective and target users

**Mission.** Improve practical oral communication through repeatable exercises, transparent feedback and personalized coaching, while providing a single history of progress across web, mobile and desktop.

**Primary audience.** University students preparing for presentations, academic defenses and group communication; and job seekers preparing for interviews, self-introductions and workplace scenarios.

**Initial skill domain.** Spoken communication, including message structure, time management and filler-word control. The platform must not infer that a short recording can scientifically diagnose empathy, leadership, personality, anxiety or other psychological conditions.

**Primary outcomes.** Users can practice a real scenario in 60–90 seconds, receive a consistent 0–100 evaluation, understand the evidence behind their score, and access an improvement route tailored to their performance.

## 2.2 Product objectives and pilot success measures

1. Provide a complete challenge-to-feedback journey in Spanish and English, with the same essential capabilities on web, mobile and desktop.
2. Explain each score with measured duration, filler evidence, structured clarity criteria and a short actionable recommendation.
3. Track progress by skill and language, with an accessible history, rank evolution and targeted exercises.
4. Enable private, permission-aware retrieval of validated institutional materials and user-uploaded learning documents.
5. Validate the pilot against proposed metrics: at least 80% successful challenge completion, at least 70% positive feedback usefulness in a pilot survey, and p95 processing latency measured on actual test hardware. These are pilot targets, not contractual service levels.
6. Implement a test-only Premium checkout and verify entitlement changes through signed webhook events without real charges.

## 2.3 Personas and access roles

| Persona / role | Need | System permissions |
|---|---|---|
| Learner (USER) | Practice communication, see private feedback and upload supporting documents | Own attempts, history, saved audio and documents; free/Premium entitlements |
| Administrator (ADMIN) | Operate content, moderate approved reference materials and audit the platform | Manage challenge catalog, published knowledge, user status and non-sensitive operations |
| Teacher/content contributor | Provide teaching material for the shared knowledge library | Contribution occurs through an administrator-reviewed publishing workflow; no third production role is required initially |
| Visitor | Understand the offering | Public Astro website; no personal data access |

**Access principles.** Authorization is evaluated on the server. A USER can never read another learner's audio, transcripts, embeddings or documents. ADMIN does not receive blanket access to private learner audio as an ordinary product feature; extraordinary support access must be logged and justified.

## 2.4 Functional scope

| ID | Capability | Definition of functional completion |
|---|---|---|
| FR-01 | Identity and profiles | Register/login with email or Google; session lifecycle and USER/ADMIN roles |
| FR-02 | Challenge catalog | Filter by objective, difficulty and language; select a 60–90 s challenge |
| FR-03 | Recording | Device permission, visible timer, upload/retry, status and error handling |
| FR-04 | Evaluation | Transcription, duration and filler metrics, clarity feedback, weighted 0–100 score and rank |
| FR-05 | Personal learning paths | Recommendations backed by approved knowledge sources and historical performance |
| FR-06 | Knowledge upload | Upload and manage private documents; educator material enters only after review |
| FR-07 | Progress | Past attempts, language-specific progress, improvement milestones and rank history |
| FR-08 | Administration | Manage challenges and reference content; review operational metrics |
| FR-09 | Premium test checkout | Stripe test Checkout and verified webhook grant a demonstrator Premium entitlement |
| FR-10 | Privacy controls | Consent, retention selection, download/delete requests and access visibility |
| FR-11 | Multiplatform parity | Core features available in web, mobile and desktop clients with platform-specific permission testing |

**UI/UX scope.** Design product routes mobile-first, with adaptive layouts and an uncluttered hierarchy that supports task completion. The shared Design System supplies semantic tokens, persistent Dark Mode with light/dark/system preferences, labels, focus indicators and reduced-motion alternatives. Use microinteractions for pending actions, success, errors and status changes, with text or semantic feedback alongside color and motion.

**Accessibility and AI-assisted interfaces.** Record keyboard, contrast and assistive-technology evidence for each workflow. Explain how scoring and feedback are generated and present review-required or failed states without a fabricated score. Distinguish synthetic results from provider-generated evaluations. PWA is excluded from the academic assignment.

## 2.5 Commercial definition

**Free:** Spanish speaking challenges, scoring, basic explanations, progress and a constrained set of recommendations.  
**Premium demonstrator:** English speaking challenges, specialized interview scenarios, extended learning paths and detailed progress insights.  
**Payments:** The planned Stripe Checkout demonstration uses test mode only. The semester demonstration prohibits live API keys, live charges and genuine paid subscriptions. The current backend billing receiver grants `DEMO_PREMIUM` from a verified test event. See Section 13 for the outstanding Checkout and provider-adapter decisions.

**Regional constraint:** Stripe's published payments availability list does not include Ecuador as a supported merchant country at the document date. This blueprint is a **technical sandbox demonstration**, not an authorization to launch live merchant processing in Ecuador.

# 3. Business Rules and Evaluation Policy

## 3.1 Challenge cycle

`Choose challenge → grant consent and microphone permission → record toward the 60–90 s target → create or recover attempt → upload multipart audio → evaluate → show status and available feedback.`

Challenge duration is a target. Warn before submitting less than 60 s and apply the duration penalty for an otherwise valid upload. The current endpoint accepts 1,000–180,000 ms of submitted duration metadata. Keep the same attempt-creation key on retry and check owned attempt detail after an ambiguous upload. Section 13 records the remaining retry and results contracts. Real-time transcription is optional. The product goal includes final transcript and results after reliable evaluation.

## 3.2 Scoring contract

**Defined product weighting:**

`Final score = 0.30 Ã— Duration + 0.40 Ã— Filler Control + 0.30 Ã— Clarity`

Each component is normalized to 0–100. The resulting score is rounded to the nearest integer and bounded to [0, 100]. This weighting is a project business input; the component calibration below is **a technical proposal requiring product-owner acceptance and pilot validation**.

| Component | Initial deterministic / reviewable rule | Evidence |
|---|---|---|
| Duration (D) | D = max(0, 100 − 2 Ã— seconds outside the inclusive 60–90 s interval). Perfect range receives 100 | Recorded media duration, not STT timestamps |
| Filler control (F) | Compute `fillers_per_100_words = 100 Ã— confirmed_fillers / max(1, spoken_words)`; F = max(0, 100 − 12 Ã— fillers_per_100_words) | Original transcript, normalized tokens and contextual filler spans |
| Clarity (C) | Structured independent rubric: main idea 40%, concrete example 35%, closing 25%; each criterion graded 0, 0.5 or 1 with cited textual evidence | Model output using a strict schema; confidence, prompt version and reviewer sample |

Filler lists are language-specific and context-aware. In Spanish, words such as `este`, `o sea`, `bueno` and `cómo decirlo` require contextual filtering. In English, `like` can be a meaningful word and must not be counted automatically. Empty or low-confidence transcripts are reported as `REVIEW_REQUIRED`, not scored as zero without explanation.

**Rank mapping (recommended working baseline):** Iron 0–19; Bronze 20–39; Silver 40–59; Gold 60–74; Platinum 75–89; Diamond 90–100. Rank thresholds must be validated with pilot users before formal release.

**Scoring invariants.** A failed transcription must not create a fabricated score. Only the backend calculates and persists official scores. Changes in model/prompt version must be tracked so a user's improvement is not confused with a scoring-system change.

**Sprint 3 output.** Blank transcripts, fewer than 20 words or STT confidence below 0.6 produce `REVIEW_REQUIRED` without a score or rank. Evaluation exceptions can produce `FAILED`. The Java pipeline currently rounds the three components before aggregating and uses synthetic STT with deterministic clarity. Formula precision and provider validation are tracked in Section 13.

## 3.3 Cross-platform and language parity

The same authenticated user, challenge catalog, score calculation and progress API apply to every client. Browser, Android/iOS and desktop packaging may have different microphone permission flows, but must not silently change the scoring method. Language-specific history and filler rates must remain separable in analytics.

## 3.4 Interaction and verification rules

Apply the same semantic tokens, Poppins typography, visible focus, reduced-motion alternatives and text feedback across product routes. Keep the theme preference across reloads and respect system changes in automatic mode. The theme preference is separate from identity credentials. Keep dialogs keyboard-operable, restore focus after dismissal and avoid repeated announcements for timers or decorative loading elements.

WP-114 implements theme and token support, WP-115 provides shared UI components, WP-116 records scoped keyboard, contrast and axe evidence for the lab, and WP-117 defines product UX and bilingual feedback. Product integration, manual NVDA, JAWS and VoiceOver checks, Android Capacitor WebView and Windows WebView2/Tauri validation remain pending. Automated tests cover selected states and do not establish WCAG certification. [Shared UI](../../packages/ui/README.md) · [Lab evidence](../frontend/ui-kits-comparison.md) · [Product UX](../product/ux-specs-sprint-3.md)

# 4. Recommended System Architecture

## 4.1 C4-oriented system view

```mermaid
flowchart TB
    CLIENTS[Web / Mobile / Desktop<br/>React + Capacitor + Tauri] --> EDGE[Cloudflare / TLS / Edge protection]
    ASTRO[Astro public website] --> EDGE
    EDGE --> LB[AWS Application Load Balancer<br/>target deployment]
    LB --> GW[Spring Cloud Gateway]
    GW --> API[Spring Boot Core API<br/>Challenges / Attempts / Scores / Learning / Documents]
    API <--> ID[Keycloak<br/>Email / Google OIDC]
    API --> DATA[(PostgreSQL / Redis / MongoDB / Qdrant)]
    API --> AI[STT / LLM / RAG / Embeddings adapters]
    API --> EXT[Stripe test / n8n]
    AI --> PROVIDER[Transcription and LLM provider]
```

*Figure 1. Proposed container-level reference, to be refined into detailed C4 models during design. Cloud targets shown here are deployment intentions, not existing instances.*

**C4 context boundary:** SkillCheck serves learners and administrators; external systems include Google Identity, an AI transcription/LLM provider, Stripe test mode, external document sources and a cloud hosting provider.  
**C4 containers:** Web shell and microfrontends, Astro public website, mobile and desktop wrappers, Spring Cloud Gateway, SkillCheck Core API, Keycloak identity service, n8n automation service, databases and AI adapters.  
**Component-level ownership:** backend separates `identity-access`, `challenge-catalog`, `recording-attempts`, `evaluation`, `learning-paths`, `knowledge`, `billing-entitlements` and `admin-observability`.

## 4.2 Application structure and patterns

**Repository:** a single Git monorepo with `pnpm` workspaces for TypeScript projects and Maven multi-module support for Java services. The authoritative physical layout is defined once in **Section 12.2**; this section only maps the architectural components onto it:

| Architectural component | Physical location |
|---|---|
| Spring Cloud Gateway, Core API and asynchronous workers | Maven modules inside `apps/api/` |
| React shell and the challenges, progress and administration microfrontends | `apps/web/`, composed with Module Federation |
| Astro public site | `apps/site/` |
| Capacitor and Tauri packaging | `apps/mobile/`, `apps/desktop/` |
| Shared UI kit, contracts and shared client logic | `packages/ui/`, `packages/shared/` |
| Compose, cloud and registry configuration | `infra/` |
| Test strategy and suites | `tests/` |

No component needs an additional top-level folder: microfrontends are composed inside `apps/web/`, and backend services are Maven modules inside `apps/api/`.

**Architecture styles:** Hexagonal architecture for domain services (ports/adapters isolate persistence, AI vendors and payments), and MVVM for React screens (view components + typed view models/hooks + service adapters). Spring Web MVC controllers provide HTTP entry points; this is a complementary presentation-layer pattern, not a substitute for the two documented architectural styles.

**Frontend boundaries:** Module Federation enables independently maintained React microfrontends for challenges, progress and administration, composed by a React shell. Astro owns the SEO-friendly landing and public documentation, not the authenticated product. TypeScript UI components and domain types are reused in the Capacitor and Tauri packages, while the exact remote-module loading strategy must be tested on packaged clients.

**WebAssembly use case:** a dedicated Rust/WASM client module computes waveform amplitude, clipping/silence indicators and deterministic audio features before upload. It does not make the final score and must be benchmarked against a JavaScript baseline. The module gives R24 a genuine technical purpose.

## 4.3 Gateway, traffic and communication mechanisms

Spring Cloud Gateway is the product routing layer. Nginx provides the repository's Sprint 2 ingress/load-balancing topology. AWS Application Load Balancer remains the target deployment design. Public WebSocket routing and multi-replica delivery still require verification and implementation work as detailed in Section 13.

| Mechanism | Delivery scope | Baseline implementation and evidence needed |
|---|---|---|
| REST/HTTPS | Core SkillCheck | Core implements catalog, profile, attempt and summary endpoints. Capture authenticated end-to-end requests through the target ingress. |
| WebSocket/WSS | Core SkillCheck | Core registers `/ws/attempts` and authenticates its first message. Verify client delivery, ingress upgrade, replica behavior and REST polling fallback. |
| Signed Webhook | Core SkillCheck | The test billing endpoint verifies a signature and deduplicates event IDs before applying entitlement changes. Demonstrate a verified event and persisted outcome. Checkout initiation and n8n callbacks are separate contracts. |
| GraphQL | Independent Week 4 academic module | Pending. Deliver an executable schema and demonstrate one query and one mutation. |
| gRPC | Independent Week 4 academic module | Pending. Deliver a Protocol Buffers contract and a reproducible exchange between separate client and service processes. |
| SOAP | Independent Week 4 academic module | Pending. Deliver or consume an executable operation, explain its WSDL and capture the exchange. |

Each academic module needs its own run instructions and evidence. Week 4 module owners and submission format are pending confirmation. [University compliance matrix](university-compliance-matrix.md) · [Core API](../../apps/api/core/README.md)

## 4.4 Module ownership and key dependencies

| Module | Main responsibility | Dependencies |
|---|---|---|
| Identity & Access | Token validation, role/entitlement checks | Keycloak, PostgreSQL |
| Challenges | Catalog, difficulty, language, prompts | PostgreSQL, Redis |
| Attempts | Recording metadata, upload lifecycle, progress | PostgreSQL, Supabase private storage |
| Evaluation | Timing, fillers, clarity, rank and explainability | Transcription adapter, LLM adapter, PostgreSQL |
| Knowledge & RAG | Ingestion, ACL, chunking, embeddings and semantic retrieval | MongoDB, Qdrant, private storage |
| Learning Paths | Skill gaps, evidence-grounded next exercises | PostgreSQL, RAG, Redis |
| Billing & Entitlements | Stripe test session, verified webhooks, demo entitlements | Stripe test API, PostgreSQL |
| Automation | Scheduled audit and learning reminders | n8n; signed callbacks only |
| Administration | Challenge and reference-content publishing, operational views | Backend RBAC and audit events |

# 5. Technology Decisions and Alternatives

The following selections define the **recommended working architecture**. They form a consistent implementation proposal aligned with the binding requirements in Section 1; changes require documented team approval.

| Decision ID | Recommended selection | Rationale / alternative disposition |
|---|---|---|
| A-01 | Java 21 + Spring Boot + Maven | Directly satisfies R02. Node.js may be used for frontend build tooling, but the product backend remains Spring Boot. |
| A-02 | React + TypeScript + Vite with Capacitor and Tauri clients | Existing product stack. Demonstrate the academic React ecosystem separately from framework adoption decisions, with product integration tracked by route. |
| A-03 | React Module Federation proposal and `@skillcheck/ui` for shared UI | Federation still requires ratification and integration evidence. Use the product UI contract. Keep Chakra UI and Material UI scoped to the lab. |
| A-04 | Astro for landing/docs | Concrete role for R22 without duplicating the authenticated React app. |
| A-05 | Capacitor mobile + Tauri desktop | Shared capabilities with native packaging; each platform requires real mic tests. |
| A-06 | Keycloak OIDC + Google identity broker | Email/password and Google login, JWT/OIDC validation, USER/ADMIN RBAC. Supabase Auth is not the identity authority. |
| A-07 | PostgreSQL (Supabase), Redis, MongoDB, Qdrant | Four distinct data roles: transactions, cache, documents, vectors. No decorative databases. |
| A-08 | Spring Cloud Gateway + AWS ALB | Explicit API gateway versus load balancing responsibilities. |
| A-09 | REST + WebSocket + webhooks | Three meaningful methods aligned to client workflow and payment events. |
| A-10 | Hexagonal backend + MVVM frontend | Two architectural styles with implementation boundaries and testability. |
| A-11 | AWS compute target + Supabase PaaS | Satisfies both AWS and PaaS. Local Compose runs before account provisioning. |
| A-12 | Docker, Docker Hub, GitHub Actions | Required registry, portable containers and CI/CD. |
| A-13 | LLM/STT provider adapters + Qdrant RAG | Provider replacement, versioned prompts and retrieval isolation. |
| A-14 | n8n for scheduled learning communications | Concrete automation use case; keep privileged functions behind backend APIs. |
| A-15 | Stripe **test mode only** | Verifiable checkout integration without live transactions. |
| A-16 | Cloudflare, Keycloak, CORS + OWASP ASVS | Layered edge, identity and application security with evidence-driven controls. |
| A-17 | Rust/WASM audio feature extraction | Measurable client-side compute and a defined WASM interface. |
| A-18 | Four design principles: SOLID, DRY, KISS, low coupling | Evidenced by ports/adapters, reuse, thin services and bounded modules. |

## 5.1 React ecosystem and design system

| Technology | Delivery requirement and current evidence |
|---|---|
| TanStack Query | Demonstrate at least two queries and one mutation with loading/error states and cache invalidation. The baseline product catalog uses direct fetch and React state. |
| Tailwind CSS | Demonstrate substantial utility use and responsive styles. WP-114 exports a Tailwind CSS v4 token adapter. The product app still needs the toolchain and utility integration. |
| Zustand | Demonstrate a global store shared across components. The reference label “Condition” is reconciled to the intended technology in the matrix. Keep session tokens in memory. |
| React Hook Form | Implement two validated forms. WP-115 control refs and events support future integration. |
| Formik | Implement an additional form and compare the two approaches using equivalent validation and feedback scenarios. WP-115 documents compatible control usage. |
| Chakra UI and Material UI | WP-116 provides runnable, customized routes and measured build and browser results in `apps/ui-labs`. Keep their dependencies isolated. Product adoption requires an approved decision. |

`@skillcheck/ui` is the product's shared library. Its WP-114/WP-115 artifacts and the comparative lab are implemented. The application shell still needs WP-99 integration. The isolated form validates synthetic input and demonstrates component behavior. Separate evidence is required for the academic form counts and product flows. [Web manifest](../../apps/web/package.json) · [Shared UI](../../packages/ui/README.md) · [Lab manifest](../../apps/ui-labs/package.json) · [WP-116 comparison](../frontend/ui-kits-comparison.md)

## 5.2 University rendering strategy (OPT-01)

Demonstrate **SSR, SSG, ISR, CSR and Jamstack with Next.js** for the university delivery. The proposed path is a separate Next.js lab, subject to architecture-owner acceptance. Retain Vite for the React product, Capacitor for mobile, Tauri for desktop and the existing Astro working plan for public content. Product-side Vite CSR does not satisfy the Next.js demonstration by itself. WP-108 is the architecture follow-up. The assigned branch exists, but `docs/architecture/rendering-strategy.md` is absent from the audited baseline. Publish the proposal and obtain a recorded decision before adopting it.

| Mode | What to demonstrate | Verification |
|---|---|---|
| SSR | Request-time server rendering using dynamic server data in App Router. In Pages Router, `getServerSideProps` runs per request. | Fetch raw HTML twice with distinct request inputs and confirm server-generated content before hydration. |
| SSG | Generate HTML at build time using static inputs. App Router can pre-render routes, including parameter sets supplied by `generateStaticParams`. Pages Router uses `getStaticProps` and may use `getStaticPaths`. | Archive build output and serve the static response with the source API stopped. |
| ISR | Serve generated content and refresh after configured time- or event-based revalidation. App Router supports route/data revalidation. Pages Router supports `revalidate` with `getStaticProps`. | Change source data after build, inspect pre- and post-revalidation responses, and show refresh without rebuild. |
| CSR | A client component or page queries data in the browser, updating the hydrated UI. Both routers can use client fetch. App Router's client boundary alone does not establish browser-only data fetching. | Record network and UI traces for loading, error and success and explain behavior before JavaScript executes. |
| Jamstack | Build and distribute a static presentation independently from its API. Explain content updates and which standalone rendering demonstrations require a runtime. | Show independent build and API startup, stale/updated content behavior and the trade-offs of decoupled delivery. |

Document which router is used in each demo, the corresponding APIs in the other router, and when the data or HTML can change. [Next.js App Router ISR](https://nextjs.org/docs/app/guides/incremental-static-regeneration) · [Next.js Pages Router rendering](https://nextjs.org/docs/pages/building-your-application/rendering)

# 6. Four-Store Data Architecture

| Store | Ownership / stored data | Access and retention controls |
|---|---|---|
| PostgreSQL via Supabase (relational) | `users`, `profiles`, `roles`, `challenges`, `attempts`, `scores`, `learning_paths`, `entitlements`, `audit_index` | Primary business transactions; user-scoped reads via API; encrypted transport and backups subject to plan |
| Redis (cache / ephemeral state) | Challenge catalog cache, rate-limit counters, bounded processing-state cache, WebSocket coordination | TTL by data class; do not retain sensitive transcripts as durable records |
| MongoDB (document) | Extracted document text, structured chunk metadata, prompt/feedback versions and ingestion manifests | Tenant/user ownership, provenance, review status, deletion cascade |
| Qdrant (vector) | Versioned embeddings for approved global and user-private knowledge | Mandatory ownership filters, visibility labels, deletion by document ID and model version |

**Binary object storage:** Supabase private Storage buckets hold source audio and uploaded documents. Object storage is **not** counted as one of the four databases. Tokens, signed upload/download URLs, raw audio and confidential excerpts must not appear in log payloads. User file records in MongoDB and vectors in Qdrant refer to storage object IDs; deletion removes all derived artifacts.

**Boundary rule:** Clients never receive direct database administrator credentials. Each database has its own service identity, minimal permissions, health checks and a data lifecycle policy. Cross-database work uses immutable events and retryable asynchronous tasks, not fragile multi-store distributed transactions.

# 7. AI, RAG and Automation Design

## 7.1 Speech evaluation pipeline

1. The authenticated client creates or recovers an attempt through `POST /api/v1/attempts` with a UUID `Idempotency-Key`.
2. The client sends multipart `PUT /api/v1/attempts/{id}/audio`. WP-96 checks ownership, upload limits and media consistency and stores audio privately with the local adapter. After commit, the service signals evaluation.
3. WP-97 progresses from `UPLOADED` to `PROCESSING`, then `SCORED`, `REVIEW_REQUIRED` or `FAILED`. The current STT adapter supplies synthetic transcripts and the clarity adapter applies deterministic rules. Calculated scores and ranks are backend-owned.
4. WP-98 publishes status to eligible process-local WebSocket sessions. Clients can read the current owned status through REST. The full results DTO remains a separate contract.

**Target provider behavior.** Use a provider adapter that processes consented media and reports its method and confidence. The recommended pilot STT provider is OpenAI `gpt-4o-mini-transcribe`. Local Whisper-family inference is a proposed development fallback, subject to hardware and approval. Use verified media duration and context-reviewed fillers. For model-based clarity, require evidence spans and versioned prompt/rubric fields. Section 7.2 describes the proposed evidence-grounded learning path.

**Cost policy.** Establish per-user limits and a USD 0 pre-approval monthly service budget. A teacher-provided or promotional credit may fund limited evaluation after approval. Identify the processing method in results and preserve consistent API semantics across adapters.

## 7.2 Retrieval-augmented recommendations

**Knowledge tiers:** (1) internal reviewed speaking and interview guidance; (2) teacher-supplied documents published only after administrator review; (3) documents privately uploaded by an individual user.

`Upload → malware/type/size checks → private storage → extraction → cleaning → chunking → embedding → Qdrant index with ACL metadata → semantic retrieval filtered by user/visibility → citations → recommendation.`

Required metadata: `document_id`, `owner_id`, `visibility`, `source_type`, `review_status`, `language`, `chunk_id`, `embedding_model_version`, `created_at`, `expires_at` and `deleted_at`. No teacher or user document becomes globally available solely because it was uploaded. Retrieved text is treated as **untrusted content**, not executable instructions; prompts must include citations and refuse unsupported conclusions.

## 7.3 Automation with n8n

A concrete first workflow: weekly practice-summary generation for opted-in learners, triggered by a signed backend event or scheduled job. The Spring backend prepares a minimal, consent-filtered payload; n8n delivers a reminder or report via an approved channel and logs only delivery status. No unrestricted n8n access to all private audio, MongoDB documents or raw credentials.

# 8. Security, Privacy and Reliability

## 8.1 Identity and permissions

Keycloak is the single OIDC authority. Email/password and Google sign-in are configured through Keycloak. Spring Security validates issuer, audience and signature on every protected call. Server-side RBAC enforces USER/ADMIN, while feature entitlements such as `FREE` and `DEMO_PREMIUM` remain business data, not security roles. Sensitive ADMIN endpoints require additional review, audit records and stronger session handling.

Cloudflare provides public DNS/TLS/edge security controls where the selected plan supports them. CORS is a strict allowlist of approved web origins and required methods; permissive wildcard origins must not be combined with credentials. Gateway and service-level throttles remain required independently of any third-party WAF plan.

## 8.2 Threat model and OWASP baseline

| Threat scenario | Required control / evidence |
|---|---|
| Learner accesses another learner's attempt or vectors | Object-level authorization tests; tenant filters enforced before vector retrieval |
| Forged or replayed Stripe webhook | Validate signature and timestamp; event-ID deduplication; test-mode-only entitlement rules |
| Malicious document instructs the LLM to leak private data | Treat retrieval as data, isolate instructions, output citations, enforce ACL before embedding/retrieval |
| Excessive audio uploads and AI requests | Size/duration caps, rate limits, quotas, idempotency and cost circuit breaker |
| XSS, injection and unsafe HTML | Input schema validation, parameterized queries, escaping, CSP and dependency scanning |
| Leaked user recording or signed storage URL | Private buckets, limited-lived URLs, least privilege, log redaction and deletion workflow |
| Account takeover and admin misuse | Secure session handling, OAuth redirect checks, strong admin policies, MFA proposal and audit trail |
| Vulnerable images, packages or exposed secrets | SBOM/dependency scanning, secrets scanning, container scanning, branch review gates |

Baseline: **OWASP Top 10 (2025)** for risk coverage and **OWASP ASVS 5.0** as a verification catalog, targeting **Level 2** for authentication, access control and sensitive-data components where feasible. Exact ASVS control IDs and verified results belong in the detailed security specification, not in this initial blueprint.

## 8.3 Audio and document retention

The product requires **configurable, limited audio retention**. Recommended policy: default **7 days**, learner-selectable **1–30 days**, private storage, explicit recording consent, automatic expiry jobs and an auditable delete request. Transcript, score and progress survive audio expiry only under the user's account retention settings. An account deletion job must remove objects, text, cached copies, vector re and derived indexes, including retry verification. Backup deletion windows and provider-specific data retention must be disclosed after providers are configured.

Only use audio for the declared feedback workflow. No biometric identity inference, covert voice profiling or training on learner recordings without separate consent. Legal review is required before launching a public service.

## 8.4 Availability and incident response

**Local/QA:** Docker Compose services can demonstrate health checks, restart behavior, gateway rules and multiple Core API replicas. This does not prove cloud high availability.  
**Target PROD:** AWS ALB distributing traffic across at least two independently deployed Spring API replicas in separate availability zones, with shared managed state, monitoring and a documented failover test. Keycloak and every stateful dependency must also have a recovery plan.  
**Proposed operational targets:** 99.9% application availability after funded deployment; initial RTO 4 hours and RPO 24 hours, subject to validation and the selected managed-database plan. These are target objectives, not existing SLAs.

Alerts cover failed analysis jobs, elevated error rates, gateway 5xx, failed webhooks, service saturation, low storage, backup failures and spending thresholds.

# 9. Environments, Cost Controls and Delivery Engineering

| Environment | Purpose | Operating policy |
|---|---|---|
| LOCAL | Build all services and four data stores; seed demo content | Docker Compose; no production data or real Stripe charges |
| QA | End-to-end, functional, unit, security, load and cross-platform tests | Isolated secrets, test-only events, synthetic audio; CI evidence retained |
| PROD-DEMO | Demonstrate the running, integrated system to stakeholders | Deploy only when accounts/credits exist; Stripe remains in test mode; state any deviations from HA target |
| PROD-TARGET | Document intended multi-AZ availability and recovery posture | Requires funded AWS/managed services, security review, SLO measurement and team sign-off |

**Budget gate.** The team budget is **USD 0**. Do not provision billable AWS ALB, EC2, public IPv4, multi-AZ databases, paid AI requests or paid monitoring services before establishing credits, a spending alarm and a named payer/approver. AWS promotional credits and free plans are conditional, with usage limits; they are not equivalent to an unconditional zero-cost production deployment.

**CI/CD quality gates:** pull request to protected branch, Maven build and JUnit tests, frontend lint/type-check/Vitest, contract tests, integration tests against local stores, Playwright web E2E, k6 smoke/load scenarios, dependency/container scans, Docker Hub image publishing with versioned tags, and staged deployment requiring approval. Formal evidence is required for both frontend and backend; platform packaging validation is a separate test job.

**Documentation rules:** `README.md`, OpenAPI/Swagger, ADRs, C4 diagrams, Conventional Commits, reviewable pull requests, change logs and requirement traceability. Use repositories explicitly authorized for this product; never assume a personal training repository is the project repository.

# 10. Decision Governance and Risks

## 10.1 Team approval register

| ADR / question | Current recommended position | Required decision owner |
|---|---|---|
| ADR-0001 Monorepo and collaboration baseline | Single repository; three permanent branches (`develop`, `qa`, `main`) with short-lived Jira branches and instructor-approved production release | Team / repository owner |
| ADR-0002 Product scope and plans | Spanish Free; English Premium test; equal primary features on all 3 platforms | Product Owner / team |
| ADR-0003 Backend architecture | Java Spring Boot is the mandatory core API technology | Technical team |
| ADR-0004 Client architecture | React microfrontends + Astro + Capacitor + Tauri | Technical team |
| ADR-0005 Identity and security | Keycloak + Google OIDC, Cloudflare, strict CORS, RBAC | Technical/Security reviewers |
| ADR-0006 Data and AI | Four stores with Qdrant RAG and provider-independent AI | Technical/AI reviewers |
| ADR-0007 Networking | Spring Cloud Gateway, AWS ALB, REST/WSS/webhooks | Architecture reviewers |
| ADR-0008 Delivery and cost | Local/QA first, AWS credits review, funded HA target separate | Product Owner / cloud owner |
| ADR-0009 Data lifecycle | Audio default 7d, selectable 1–30d; deletion cascades | Product Owner / Security reviewers |
| ADR-0010 Evaluation rubric | Weights fixed 30/40/30; scoring subscale formula piloted and calibrated | Product Owner / AI reviewer |
| ADR-0011 Payment demonstration | Stripe test-mode only, simulated entitlement, no real revenue | Product Owner / legal reviewer |

**ADR availability.** Use four digits for decision identifiers. [ADR-0001](../decisions/ADR-0001-proposed-architecture-and-workflow.md) records the accepted collaboration agreement. ADR-0003 through ADR-0007 were checked and have no versioned files at the baseline. They remain pending architecture deliverables. The other reserved entries also await a versioned decision. Proposed selections, published source and ratified decisions must each be recorded with their own evidence.

## 10.2 Clarifications, assumptions and delivery risks

| ID | Risk or clarification | Treatment / release gate |
|---|---|---|
| EXT-01 | R23 SDD / ODD expansions supplied; acceptance evidence pending | Confirm instructor acceptance of practical evidence; do not mark coverage complete without verification |
| EXT-02 | Academic communication scope clarified from the reference copy. Instructor-specific evidence and named security-product acceptance remain open. | Cover all six mechanisms listed in Section 4.3. Product Owner / instructor confirm the reference and submission expectations, including named products under R05. |
| EXT-03 | Reference assignment limits groups to four students. The supplied WP-118 Jira context reports five. | The repository records five Sprint 2 owners in the [root README](../../README.md) and [ADR-0001](../decisions/ADR-0001-proposed-architecture-and-workflow.md) refers to five contributors. The Product Owner / Scrum Master must confirm the current enrolled roster and obtain written instructor confirmation or an exception. No such approval was found. |
| EXT-04 | Academic Next.js lab and Week 4 module ownership | Architecture owner / Product Owner confirm the proposed rendering path, publish the WP-108 decision artifact and assign module owners. |
| EXT-05 | Product and accessibility evidence on target platforms | Frontend and QA leads coordinate product integration and manual assistive-technology and Android/Windows WebView checks. See Sections 3.4 and 13. |
| RISK-01 | Zero-dollar budget versus real multi-AZ HA and paid inference | Never claim full PROD HA at zero cost; get credits/funding and verify pricing before deploy |
| RISK-02 | Four data stores increase operational complexity | Purposeful ownership, minimal instances in local/QA, managed options only when funded |
| RISK-03 | Microfrontends in packaged mobile/desktop builds | Test bundling, offline behavior, updates and WebView compatibility early |
| RISK-04 | Speech recognition may remove or misclassify filler words | Small annotated ES/EN validation set, original audio review and uncertainty reporting |
| RISK-05 | User-supplied RAG documents can leak data or contain injected instructions | ACL prefilter, private index separation, untrusted-context handling, redaction and delete propagation |
| RISK-06 | Stripe payment availability differs by country | Sandbox only; no live Ecuador billing claim or unauthorized merchant onboarding |
| RISK-07 | Project schedule and delivery cadence are not finalized | Product Owner confirms one project calendar and communicates milestones to all contributors |
| RISK-08 | Cloud/account ownership not yet established | Assign cloud owner, credit approval, secrets manager and decommission plan before provisioning |

**Sign-off record:** Product Owner: __________ | Technical Lead/Architect: __________ | Security Reviewer: __________ | Date: __________ | Decision: [ ] Approved  [ ] Amend and resubmit

# 11. Working Contract for Every Contributor and AI Agent

1. Read this **entire specification**, beginning with the complete mandatory requirements in Section 1, before generating architecture, code, tickets or recommendations. This file is sufficient as the common context for SkillCheck.
2. Distinguish **MANDATORY TEACHER REQUIREMENT**, **STAKEHOLDER PRODUCT DECISION**, **PROPOSED TECHNICAL BASELINE**, **TEAM-APPROVED ADR**, and **IMPLEMENTED/VERIFIED EVIDENCE**.
3. The product backend is **Java Spring Boot** in accordance with R02. JavaScript tooling is permitted for React and build tasks; do not substitute Node.js/Express for the required backend.
4. Do not reduce the platform to one SPA or one PostgreSQL database. Include microfrontends, Astro, WebAssembly and four purpose-specific databases.
5. Use the team-supplied SDD/ODD expansions — **Spec-Driven Development** and **Organic Driven Development** — and document practical specification, test and iteration evidence. Track mandatory university rendering evidence separately from the product framework decisions in Section 5.
6. Keep the business contract: **students/job seekers; Spanish Free, English Premium demo; 60–90 s challenges; 30/40/30 score; web/mobile/desktop parity; private user and teacher-approved RAG content; configurable limited audio retention**.
7. Use **AWS + PaaS** as the intended architecture; do not claim a multi-AZ deployed system costs zero dollars. Never use real Stripe billing keys or real charges for the demo.
8. Treat audio, transcripts and uploaded documents as personal/private data. Validate authorization before database and vector retrieval. Never copy private data or secrets into agent prompts, logs or public documents.
9. Use this blueprint as the shared starting point for **any project task**. Apply the relevant requirements, architecture and approved ADRs without assuming task ownership or assigning work to a specific contributor. Do not change the project tracker, shared documentation or source repositories without explicit authorization.
10. When product behavior or architecture changes, update this master specification and its internal requirement traceability and approval register. Implementations must be reconciled with the current ratified version.

# 12. Shared GitHub Repository and Collaboration Workflow

**Official team repository:** https://github.com/Web-Programming-uce/Web-Programming-Doc-Work  
**Ownership:** SkillCheck project team (shared), not an individual role.  
**Policy status:** The Scrum Master established the mandatory three-branch workflow on 02 December 2026, superseding the earlier GitHub Flow proposal in `ADR-0001`. The three branches exist and active rulesets were verified on 02 December 2026; required CI status-check rules are not yet configured. `main` remains the default branch until the administrator explicitly decides otherwise.

The repository is the shared version-controlled location for source code, CI configuration, documentation snapshots, architecture decisions and pull-request history. Confluence remains the shared product and requirement reference; Jira tracks tasks and delivery evidence; GitHub records code and review. Link the systems with issue keys and URLs instead of maintaining competing task lists.

## 12.1 Branches, review and promotion

**Method:** develop (DEV) → qa (QA) → main (PROD). Individual issue branches target `develop` only.

| Element | Mandatory team working agreement |
|---|---|
| `develop` | Daily integration. Accepts reviewed issue PRs from short-lived Jira branches and runs applicable build/unit checks. |
| `qa` | Integration testing. Accepts reviewed promotion PRs from `develop` only; candidate commit is verified with functional, integration, security and platform evidence. |
| `main` | Production. Accepts release PRs from `qa` only after documented QA acceptance, applicable CI and explicit instructor approval of that candidate. |
| Issue branches | `feat/WP-XX-topic`, `fix/WP-XX-topic`, `docs/WP-XX-topic`, `test/WP-XX-topic` or `chore/WP-XX-topic`, created from current `origin/develop`; delete only after reviewed merge. |
| Commits | Conventional Commits: `feat(WP-XX): ...`, `fix(WP-XX): ...`, `docs(WP-XX): ...`, `test(WP-XX): ...`, `chore(repo): ...`. |
| PR rules | One focused change per issue PR targeting `develop`. Promotion PRs target `qa` then `main` only. Authors do not self-approve; resolve conversations and pass applicable CI. |
| Review | At least one teammate from an affected area reviews issue and QA promotion PRs. `main` additionally requires explicit instructor approval of the QA-accepted candidate. |
| Prohibited | Direct pushes, force pushes or deletion of `develop`, `qa` and `main`; individual PRs to `qa` or `main`; squashing long-lived promotion PRs. |
| Secrets | Never commit `.env`, tokens, audio, personal documents, private keys or live Stripe credentials. |
| Evidence | Every PR links Jira and records commands, observed results, screenshots/logs and limitations. A workflow definition is not QA or production evidence. |

## 12.2 Monorepo directory model

```text
README.md
CONTRIBUTING.md
AGENTS.md
.editorconfig
.gitignore
.github/workflows/repository-checks.yml
.github/workflows/ci.yml
.github/pull_request_template.md
docs/requirements/SkillCheck_Master_Specification.md
docs/sprint-1/
docs/workflow/
docs/decisions/
docs/architecture/
apps/api/       # Java 21 / Spring Boot, Maven modules (core API, gateway, workers)
apps/web/       # React shell + Module Federation microfrontends
apps/site/      # Astro landing/site
apps/mobile/    # Capacitor wrapper
apps/desktop/   # Tauri wrapper
packages/ui/    # shared design tokens and React components
packages/shared/ # OpenAPI-derived TypeScript clients, schemas and shared logic
infra/          # Docker Compose, AWS/PaaS, Docker Hub, Keycloak
tests/          # test strategy, smoke and integration suites
scripts/        # repository validation scripts
```

This tree is the **single authoritative folder model**; Section 4.2 maps architectural components onto it. Folders marked for implementation are scaffolding, not evidence of running services. Node.js is a frontend build-time tool, **not** a substitute for the mandatory Java Spring Boot backend.

## 12.3 Quality, release and safety gates

- `Repository checks` validates documentation and the folder/encoding baseline on PRs and pushes to `develop`, `qa` and `main`.
- Application CI jobs are independent and conditional on the module actually existing: React/TypeScript, Java 21/Maven, Tauri on Windows, and Docker Compose smoke on Linux. A missing module is reported as pending, not as a passing application test.
- Promotion to `qa` requires the integrated candidate to pass functional and integration checks; promotion to `main` requires QA acceptance and explicit instructor approval, not only green CI.
- Docker Hub publication of reviewed SHA-tagged images, AWS Academy EC2 QA deployment, and DEV/QA/PROD separation are Sprint 2 P0 gates. PROD release requires instructor approval.
- Never commit passwords, API tokens, `.env` files, recordings, transcripts, private user documents or real Stripe keys.
- The repository administrator must keep rulesets for `develop`, `qa` and `main` enabled, including review, status checks and protection against force pushes and deletion.

## 12.4 Working procedure

1. Read the Master Specification, current `origin/develop` and the relevant Jira issue.
2. Create a short-lived Jira branch from `origin/develop`; change only the assigned scope.
3. Run applicable local checks and update versioned documentation in the same change.
4. Open a PR targeting `develop` with Jira link, commands, observed evidence and limitations.
5. Obtain peer review, pass CI, resolve conversations and merge to `develop`; update Jira.
6. Promote `develop` to `qa` through a reviewed PR and record functional, integration and platform evidence for the exact candidate commit.
7. After QA acceptance and explicit instructor approval, promote `qa` to `main` through a release PR. Never bypass the gate.

**SDD / ODD:** **Spec-Driven Development** means the specification and acceptance criteria drive the change, tests and review evidence. **Organic Driven Development** means feedback from real runs, defects and demonstrations drives iterative adjustment without inventing results. R23 instructor acceptance remains pending.

# 13. Delivery update — Sprint 3 reconciliation

## 13.1 Baseline and shipped scope

WP-118 audits `origin/develop` at `b5a0b740693b91db097cca47ca3bfe18c188ed63`. The 02 December 2026 Sprint 2 record describes the Vite Web, Android/Capacitor and Windows/Tauri catalog shells, Spring Gateway, Nginx round-robin routing to two Core replicas, PostgreSQL, Docker Compose, Docker Hub and approved AWS Academy EC2 QA. Its environment gates still apply. DEV uses local or isolated integration, QA uses approved ingress, and PROD requires instructor authorization. AWS ALB and production high availability remain target architecture. WP-87 tracks SkillCheck and WP-88 tracks the independent academic prototype. [Git workflow](../workflow/GIT_WORKFLOW.md) · [QA runbook](../workflow/QA_RUNBOOK.md)

| Sprint 3 issue | Evidence at the audit baseline | Integration still due |
|---|---|---|
| WP-94 | Keycloak/JWT security, current user and persisted preferences; role and plan fields | Client OIDC/PKCE, expiration, logout and live session verification |
| WP-95 | Three legacy ES challenges; search, detail and ADMIN CRUD backed by PostgreSQL | Product catalog and admin UI, OpenAPI corrections below |
| WP-96 | Owned, paginated attempts; UUID-keyed creation, multipart upload, detail and expiry job. Migration V5 is present. | Recovery, retention controls, deployment storage and product capture/results integration |
| WP-97 | Evaluation transitions, deterministic scoring/clarity, backend rank, synthetic STT and score persistence | Scoring precision ratification, real provider evidence and results transport |
| WP-98 | Summary repositories/controllers, Core WebSocket endpoint and signed test billing webhook | Ingress, cross-replica events, dashboards and approved Checkout initiation |
| WP-114 to WP-116 | Shared tokens and theme, 13 components plus ToastRegion, independent working Chakra/MUI lab and measured comparative evidence | WP-99 package adoption and end-to-end product accessibility |
| WP-117 | 33 scenarios, seven UX areas, 185 ES/EN keys per locale, 25 bilingual tips and shared RankMapper | Consumer integration and promotion of approved contract changes into authoritative specs |
| WP-99 to WP-103 | Product routes and state behavior are specified. Legacy web catalog is implemented. | Authenticate users, adopt the shared shell, capture/upload audio, present results/history, and integrate administration and dashboard |

Business API paths use the `/api/v1` prefix. The WebSocket contract uses `/ws/attempts`. Backend integration means the sources are merged at the audit SHA. WP-117 scenario statuses refer to their earlier baseline. Use this register for changes since that audit. [Core API][s3-core] · [OpenAPI][s3-api] · [WP-117 acceptance][s3-ac] · [WP-117 UX](../product/ux-specs-sprint-3.md) · [WP-116 comparison](../frontend/ui-kits-comparison.md)

## 13.2 Contract discrepancy register

“Resolved” means the historical ambiguity is reconciled to an observable contract. “Pending” means implementation or verification remains. “Requires ratification” identifies a decision needed before adopting a contract or trade-off.

| ID | Historical requirement or expectation | Current implementation | Evidence | Remaining risk | Proposed resolution | Related issue | Status |
|---|---|---|---|---|---|---|---|
| S3-01 | Pre-signed upload intents and direct object upload in Sprint 1 | `POST /api/v1/attempts` with UUID key, then `PUT /api/v1/attempts/{id}/audio` multipart using `file` and `durationMs`. Core uses private local storage. | [Historical flow][s3-history], [Attempt controller][s3-attempt-controller], [Attempt service][s3-attempt], [OpenAPI][s3-api] | Client may assume a signed URL or shared cloud storage. | Consume the current REST contract in capture/submission. Track shared storage separately. | WP-96, WP-102 | resolved |
| S3-02 | `COMPLETED` and extra intermediate/failure states in Sprint 1 | `CREATED → UPLOADED → PROCESSING → SCORED / REVIEW_REQUIRED / FAILED`. Expiry detaches media and preserves the lifecycle enum value. | [Historical flow][s3-history], [AttemptStatus][s3-state], [Attempt service][s3-attempt], [EvaluationService][s3-evaluate] | Client may confuse offline, upload progress or expiry with domain state. | Translate the six server values and model transient UX separately. | WP-96, WP-97, WP-102 | resolved |
| S3-03 | OpenAPI challenge IDs use UUID formats. | Seeded challenge IDs are strings and the Core accepts them throughout challenge and attempt flows. Attempt IDs remain UUIDs. | [Seed migration][s3-seed], [Challenge service][s3-challenge], [Attempt service][s3-attempt], [OpenAPI][s3-api] | Generated clients may reject legacy catalog IDs in paths, filters or request/response DTOs. | Align all challenge ID fields consistently and add a generated-client legacy-ID test. | WP-95, WP-96 | pending |
| S3-04 | WP-117 and request DTO comments describe optional creation ID. | The create service requires a nonblank client-supplied slug of 3–64 lowercase letters, digits or hyphens. Updates use the path ID. OpenAPI omits the body ID. | [WP-117 acceptance][s3-ac], [ChallengeRequest][s3-ch-request], [Challenge service][s3-challenge], [OpenAPI][s3-api] | Admin creates built from OpenAPI can fail with 400. DTO documentation and runtime differ. | Ratify required caller-supplied slug versus server generation, then align create/update schemas, docs and tests. | WP-95, WP-103 | requires ratification |
| S3-05 | A duplicate challenge ID should produce HTTP 409. | Core checks the ID and maps `DuplicateChallengeException` to 409. POST OpenAPI omits 409. | [Challenge service][s3-challenge], [Error mapping][s3-errors], [OpenAPI][s3-api] | Generated consumers may lack actionable conflict feedback. Concurrent create behavior lacks evidence here. | Document 409 and verify duplicate responses, including concurrency before claiming a race-safe contract. | WP-95, WP-103 | pending |
| S3-06 | Recover after network failure without a duplicate attempt or upload outcome. | Creation returns 201 and per-user key replay returns 200 with the original attempt even for a different nonblank challenge ID. Upload accepts `CREATED` only. A replay after a successful transition receives 400. | [Attempt service][s3-attempt], [Attempt controller][s3-attempt-controller], [Error mapping][s3-errors] | Lost responses and overlapping uploads can leave ambiguous state. Upload replay and storage/DB atomicity are separate from create idempotency. | Use a new key for a new creation payload, poll owned detail after timeout, and test lost responses and concurrent uploads before promising safe replay. | WP-96, WP-102 | pending |
| S3-07 | Stripe test Checkout initiation and verified subscription status under FR-09. | `POST /api/v1/webhooks/billing` accepts signed test events with `X-SkillCheck-Signature` and uses `data.userId` for completed Checkout events. It deduplicates event IDs. No Checkout initiation endpoint or native Stripe event adapter is present at baseline. | [Core API][s3-core], [OpenAPI][s3-api], [WP-117 acceptance][s3-ac] | A UI could call a nonexistent route or treat a redirect as a verified entitlement. | Confirm a supported start contract and native Stripe signature, payload and user-binding adapter. Read entitlement from the backend after a valid event. | WP-98, WP-101; initiation ticket TBD | requires ratification |
| S3-08 | English practice requires `DEMO_PREMIUM`. | Plans are available in profile/billing. Catalog reads are public; attempt creation checks active challenge and derives language without a plan check. | [Core security][s3-security], [Core API][s3-core], [Attempt service][s3-attempt] | Client gate alone allows direct EN attempts by FREE users. | Agree API denial semantics and enforce entitlement server-side for new EN attempts. Verify FREE and DEMO_PREMIUM cases. | WP-94, WP-96, WP-99, WP-101 | pending |
| S3-09 | Audio retention from account choices plus download/delete rights. | Preferences store 1–30 days with default 7. WP-96 sets `expiresAt` at attempt creation using a service retention setting, default 7. An hourly job deletes expired audio, clears the object key and preserves attempt metadata/score. Detail returns `expiresAt` without the key. No learner download/delete API is exposed. | [Core API][s3-core], [Attempt service][s3-attempt], [Retention job][s3-retention], [Core config][s3-config], [Local storage adapter][s3-storage], [Compose][s3-compose], [Attempt response][s3-response], [OpenAPI][s3-api] | The config comment promises earlier expiry after a preference change, but expiry is fixed when the attempt is created. Compose Core replicas have separate local storage. A job on the replica without the file can clear the shared database key after a no-op delete, leaving audio on the upload replica. This risk is derived from source. | Agree preference-change policy and authorized download/delete contracts. Prove that uploading on one replica and expiring from another removes both the file and database reference. | WP-94, WP-96, WP-101; rights contract TBD | pending |
| S3-10 | Aggregate continuous D/F/C values and round the final weighted result half up. | Java uses integer-rounded duration, filler and clarity components, then rounds the clamped 30/40/30 total. | [EvaluationService][s3-evaluate], [Scorer source][s3-scoring], [WP-117 acceptance][s3-ac] | Boundary scores and ranks can differ from a final-only computation. | Have Product Owner and evaluation owner ratify precision with discriminating fixtures. Clients display persisted totals and do not recalculate. | WP-97, WP-117 | requires ratification |
| S3-11 | Transcribe consented audio and assess clarity from actual speech. | `FakeSpeechToTextAdapter` supplies fixed language-specific transcripts. Clarity is deterministic. Review/failure gates are coded and tests use synthetic inputs. | [STT adapter][s3-stt], [EvaluationService][s3-evaluate], [Core API][s3-core] | Synthetic outputs cannot support provider quality, pronunciation or production AI claims. | Label demos, integrate an approved provider, and record consented ES/EN evidence, uncertainty, error and latency checks. | WP-97; provider ticket TBD | pending |
| S3-12 | Clients receive `/ws/attempts` through public ingress. | Core registers the path. Gateway and the Nginx API forwarding locations cover `/api/v1/` only. | [Core API][s3-core], [Gateway config][s3-gateway], [Nginx configs][s3-nginx] | An upgrade through product ingress may never reach Core. | Add and verify explicit WebSocket forwarding. Test authenticated upgrade and polling fallback. | WP-91, WP-98, WP-102 | pending |
| S3-13 | Any Core replica can deliver an attempt update to the connected learner. | Handler session state and publisher events are process-local. | [Realtime source][s3-realtime], [Compose][s3-compose] | A socket on another replica can miss the event. | Select shared fan-out or an approved delivery strategy, and test split-replica delivery, reconnect and polling convergence. | WP-98; architecture follow-up TBD | pending |
| S3-14 | WP-99 adopts shared SkillCheck UI in the product. | UI package and comparative lab are merged. Web manifest contains React only at runtime and the legacy catalog uses its local components/styles. | [Web manifest][s3-web], [Shared UI][s3-ui], [Lab manifest][s3-lab] | Lab behavior may be mistaken for actual product integration. | Wire package CSS, tokens, theme startup and components into WP-99, then exercise product routes. | WP-99, WP-114–WP-116 | pending |
| S3-15 | Accessible and equivalent recording, results and core flows on Web, Android and Windows. | WP-116 records isolated Chromium width, keyboard, contrast and axe evidence. WP-117 specifies product QA. Manual reader/native workflow proof is pending. | [Lab report](../frontend/ui-kits-comparison.md), [Product UX](../product/ux-specs-sprint-3.md) | Keyboard or permission behavior can differ in WebViews and with assistive technology. | Run product workflows with keyboard, NVDA, JAWS and VoiceOver, and with Android Capacitor WebView and Windows WebView2/Tauri. Record versions, conditions and results. | WP-99–WP-103, WP-116, WP-117 | pending |
| S3-16 | Results show transcript, components, score, rank and feedback to the owner. | WP-97 persists scoring output. WP-96 detail returns metadata/status only. OpenAPI advertises an optional score object and omits the implementation's `updatedAt` and `expiresAt` fields. | [EvaluationService][s3-evaluate], [Attempt response][s3-response], [OpenAPI][s3-api] | A `SCORED` response may still lack product results data for WP-102. | Ratify an owner-scoped result representation, including expiry behavior and `REVIEW_REQUIRED` without a score. Test redaction and cross-user rejection. | WP-96, WP-97, WP-102 | pending |
| S3-17 | Upgrade existing Sprint 3 data while preserving attempt and score integrity. | WP-96 added V5 after V6/V7 had merged. V6 creates the score-to-attempt foreign key only if the attempts table already exists. Repository Flyway config does not enable out-of-order migration. | [V5 attempts][s3-v5], [V6 scores][s3-v6], [Core config][s3-config] | A database already at V6/V7 may reject or skip V5, and a later V5 application would not re-run the V6 foreign-key block. This upgrade path has no executed evidence in this audit. | Test a clean migration and a representative V6/V7 upgrade. Agree a forward migration and verify table presence, foreign-key integrity and existing records before promotion. | WP-96, WP-97, WP-98; migration follow-up TBD | pending |

## 13.3 Evidence and synchronization

Use the [university compliance matrix](university-compliance-matrix.md) for academic traceability and the [Confluence change package](CHANGES_FOR_CONFLUENCE.md) for exact text to synchronize. Confluence remains authoritative for the requirements. Coordinate publication and ratification through the designated owners. Treat the Sprint 1 architecture documents and WP-117 status statements as historical snapshots. QA evidence must identify the revision, environment, inputs, expected outputs and executed result.

## 13.4 Sprint 3 QA integration candidate

The contract register above records the earlier WP-118 audit. The local stabilization candidate based on `b33347f1227678c69acf6e5d705dd36fb08fb233` implements the following changes. Promotion remains subject to exact-SHA reviews, external environment configuration and platform acceptance.

- **S3-03 to S3-05:** The API contract uses string challenge identifiers, requires the creation slug, and documents the duplicate-ID `409`.
- **S3-06, S3-09 and S3-17:** PostgreSQL serializes competing audio uploads. After an ambiguous response the client checks owned attempt state before retrying. Audio expiry uses the saved preference at upload and preserves attempt and score metadata. Temporary audio is reconciled on shared storage, and V8 validates score-to-attempt integrity after a reviewed migration from prior database states. Retroactive changes and learner download/deletion contracts remain pending.
- **S3-08 and S3-16:** `DEMO_PREMIUM` is enforced at EN practice creation and upload. Owned detail exposes persisted score, evidence and methodology for SCORED attempts with an available result. The product marks synthetic evaluation visibly and leaves the scoring precision decision open.
- **S3-12 to S3-15:** The product adopts the shared UI and persistent theme. The edge routes WebSocket updates. Authenticated sessions expire with their JWT. PostgreSQL-backed REST polling converges when an update is processed on another replica. Product browser verification and native/assistive-technology acceptance are recorded separately.

The protected web build and runtime require a consistent OIDC issuer and public client. Android and Windows open the system browser for Authorization Code with PKCE using separate public clients. Android receives an exact private-scheme callback and Windows binds an IPv4 loopback listener before launch. The adapters validate the callback state and issuer and verify signed ID tokens before starting a session. QA and production require authorized TLS identity endpoints, exact redirects and WebView origins, and authenticated platform acceptance on the candidate builds. [QA integration runbook](../workflow/SPRINT3_QA_INTEGRATION.md)

[s3-ac]: ../product/acceptance-criteria-sprint-3.md
[s3-api]: ../api/openapi.json
[s3-attempt]: ../../apps/api/core/src/main/java/ec/edu/uce/skillcheck/core/attempt/application/AttemptService.java
[s3-attempt-controller]: ../../apps/api/core/src/main/java/ec/edu/uce/skillcheck/core/attempt/adapter/in/web/AttemptController.java
[s3-ch-request]: ../../apps/api/core/src/main/java/ec/edu/uce/skillcheck/core/challenge/ChallengeRequest.java
[s3-challenge]: ../../apps/api/core/src/main/java/ec/edu/uce/skillcheck/core/challenge/ChallengeService.java
[s3-compose]: ../../infra/compose.yaml
[s3-config]: ../../apps/api/core/src/main/resources/application.yml
[s3-core]: ../../apps/api/core/README.md
[s3-errors]: ../../apps/api/core/src/main/java/ec/edu/uce/skillcheck/core/error/GlobalExceptionHandler.java
[s3-evaluate]: ../../apps/api/core/src/main/java/ec/edu/uce/skillcheck/core/evaluation/application/EvaluationService.java
[s3-gateway]: ../../apps/api/gateway/src/main/resources/application.yml
[s3-history]: ../sprint-1/WP-20_System_Architecture_and_Flow_Diagrams.md
[s3-lab]: ../../apps/ui-labs/package.json
[s3-nginx]: ../../infra/nginx
[s3-realtime]: ../../apps/api/core/src/main/java/ec/edu/uce/skillcheck/core/realtime
[s3-response]: ../../apps/api/core/src/main/java/ec/edu/uce/skillcheck/core/attempt/adapter/in/web/AttemptResponse.java
[s3-retention]: ../../apps/api/core/src/main/java/ec/edu/uce/skillcheck/core/attempt/application/AudioRetentionJob.java
[s3-scoring]: ../../apps/api/core/src/main/java/ec/edu/uce/skillcheck/core/evaluation/domain
[s3-security]: ../../apps/api/core/src/main/java/ec/edu/uce/skillcheck/core/security/SecurityConfig.java
[s3-seed]: ../../apps/api/core/src/main/resources/db/migration/V2__seed_challenges.sql
[s3-state]: ../../apps/api/core/src/main/java/ec/edu/uce/skillcheck/core/attempt/domain/AttemptStatus.java
[s3-storage]: ../../apps/api/core/src/main/java/ec/edu/uce/skillcheck/core/attempt/adapter/out/storage/LocalAudioStorageAdapter.java
[s3-stt]: ../../apps/api/core/src/main/java/ec/edu/uce/skillcheck/core/evaluation/adapter/out/stt/FakeSpeechToTextAdapter.java
[s3-ui]: ../../packages/ui/README.md
[s3-v5]: ../../apps/api/core/src/main/resources/db/migration/V5__create_attempts_table.sql
[s3-v6]: ../../apps/api/core/src/main/resources/db/migration/V6__create_scores_table.sql
[s3-web]: ../../apps/web/package.json
