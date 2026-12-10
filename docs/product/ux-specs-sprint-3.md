# Sprint 3 UX specifications

## Design and QA contract

The seven areas below are specifications for WP-99 through WP-103. Use [SkillCheck UI](../../packages/ui/README.md) with the shared tokens, local Poppins, light, dark and system themes. The comparative lab is separate from the product. Use native elements for semantics where the component library does not supply one. Use [shared ES/EN content](../../packages/shared/README.md), set the document language to the interface locale, and mark challenge or transcript language where it differs.

The layout references are 360, 768 and 1280 CSS pixels. Preserve source order and logical tab order at each width. Keep visible focus and use the 44 px target token for primary controls. Use persistent text for errors and state changes, with a single announcement where needed. Provide labels and descriptions without relying on color, placeholder text or a chart alone. Under reduced motion, use static placeholders and state changes in place of repeated animation. This document does not establish a deployed screen or platform parity.

Each area requires Chrome desktop QA, Android WebView and Windows WebView2 smoke evidence, keyboard-only assessment, and manual screen reader verification. Device permissions, OIDC callbacks, live region behavior and unsupported media capabilities require separate platform evidence.

## 1. Home / Challenge catalog

- **Goal and authorization** Help visitors find a 60–90 second practice challenge. Public visitors can read the catalog. Authentication and entitlement govern practice access. FR-02 and FR-09.
- **Route and dependencies** `/`. WP-94 for entitlement, WP-95 for legacy catalog and search/detail, WP-99 for the shell and filters, WP-100 for the recording destination.
- **Components and hierarchy** App navigation and main heading, search `TextField`, filter and sort `Select` controls, `Card` list with language/difficulty `Badge` and “Practicar” `Button` or a native navigation link styled as an action, followed by pagination and a live result count.
- **Responsive** At 360 px stack filters, one card per row and wrap pagination. At 768 px use a wrapping filter region and two columns. At 1280 px put the filter region above a three-column catalog with readable line lengths. Labels and access restrictions remain visible at every width.
- **States and messages** Show skeletons alongside loading status text during initial load, and keep filter values during refresh and “No pudimos cargar los retos”. “Reintentar” restores the same query. Empty filtering offers “Quitar filtros”. Success shows title, purpose, ES/EN and duration, with explicit demo Premium messaging where required. Public visibility of a challenge does not authorize recording.
- **Keyboard, focus and semantics** A labeled search/filter form precedes a list of challenge articles with headings. Tab follows the form, cards and a `nav` named “Paginación”, with controls “Anterior” and “Siguiente”. Announce the result count once without moving focus during typing. Keep focus on the pagination trigger during page changes unless the trigger disappears, then move to the results heading.
- **Interaction and motion** Use a bounded search delay or explicit submit, keep selected filters on backward navigation, and use static skeletons with reduced motion.
- **Platforms and QA** Web navigates through browser history, while Android and Windows preserve filters on the native back or in-app return. Verify legacy ES seed, search and sorting, empty/error, wrapped focus order and the gated practice action.

## 2. Recording

- **Goal and authorization** Let a signed-in, entitled learner explicitly consent, record, review and submit private audio. FR-03 and FR-10.
- **Route and dependencies** `/retos/:challengeId/grabar`. WP-94 for session and entitlement, WP-95 for detail, WP-96 for attempt/upload, WP-100 for capture and timer, WP-102 for submission.
- **Components and hierarchy** Challenge heading and goal, consent `Checkbox`, permission `Button`, timer `TimerDisplay`, capture status `Badge`, start and stop `Button` controls, preview, then “Repetir” and “Enviar grabación”. Use `Modal` for discard and short-recording decisions and `ToastRegion` for submission feedback. Preview uses a supported native audio control.
- **Responsive** At 360 px keep timer, consent and actions in a single column with wrapping labels. At 768 px pair challenge context with the recording panel. At 1280 px use the same two regions with a bounded width and keep the action order unchanged.
- **States and messages** Load the challenge with a labeled placeholder and an explicit missing-resource state. Consent precedes “Permitir micrófono”. If denied, show “No pudimos acceder al micrófono” with settings guidance and retry. Capture runs only after the learner chooses “Comenzar a grabar”. “Detener grabación” freezes preview and timing. A supported short recording displays “Tu grabación durará menos de 60 s y reducirá tu puntaje de duración” before confirmation, then remains eligible for submission. Invalid audio size or 1,000–180,000 ms range is a separate validation state. On failure keep the preview in memory for safe retry. Success opens the same attempt result.
- **Keyboard, focus and semantics** Use a labeled consent group, visible button names and `role="timer"` with “Tiempo restante”. Keep the timer silent per second. Announce discrete milestones such as target reached. Focus the newly available Stop after starting, then preview or Send after stopping. Close confirmations with Escape and return to the opener. Move to the results heading on accepted upload. Keyboard interaction follows each real platform permission surface.
- **Interaction and motion** Show a text recording indicator and use static feedback during capture under reduced motion. Timer reaching zero indicates the challenge target. The automatic stop policy needs WP-100 confirmation. Explicit redo or route exit must handle unsent data and stop media tracks. Do not create a second attempt on uncertain network outcomes.
- **Platforms and QA** Verify browser microphone settings, Android native permission plus WebView handling, and Windows operating-system consent plus WebView2 settings. Check backgrounding, release of tracks on exit, consent and denial, keyboard recording and cancellation, short recording, upload boundaries and retry.

```mermaid
flowchart LR
  A["Open challenge"] --> B["Accept recording consent"]
  B --> C["Request microphone"]
  C -->|Denied| D["Explain and offer retry"]
  C -->|Granted| E["Record and stop"]
  E --> F["Review capture"]
  F -->|Redo| E
  F -->|Under 60 s| G["Warn and ask to continue"]
  G -->|Continue| H["Create once with UUID key"]
  F -->|Ready| H
  H --> I["Upload multipart audio"]
  I --> J["Open the attempt results"]
```

## 3. Results

- **Goal and authorization** Explain the official assessment and offer useful practice recovery to the attempt owner. FR-04.
- **Route and dependencies** `/intentos/:attemptId`. WP-94 for session, WP-96 for owner detail, WP-97 for scoring, WP-98 for real-time status, WP-102 for the view, WP-117 for presentation content.
- **Components and hierarchy** “Resultados” heading, state `Badge`, labeled `ProgressRing` during measured progress, the “Puntaje total” and `RankBadge` only for valid scored data, duration/filler/clarity `Card` breakdown, “Cómo se evaluó”, transcript and official tip, then optional auxiliary practice tips.
- **Responsive** At 360 px stack summary, breakdown and details. At 768 px place summary next to one compact score card and allow the rest to wrap. At 1280 px fit the three components in a row with transcript and methodology beneath. Keep headings and ordered reading consistent.
- **States and messages** Render status for CREATED, UPLOADED and PROCESSING. Use accessible progress when numeric progress exists, or explanatory status text during indeterminate loading. A `SCORED` record with missing or invalid score fields shows unavailable data. `REVIEW_REQUIRED` explains that assessment needs review, without a score or rank. `FAILED` uses “No pudimos evaluar tu audio”. `404` offers a return to history without disclosing ownership. Offline recovery can resume status checks.
- **Keyboard, focus and semantics** A page heading, semantic score labels, lists for feedback and labeled disclosures for methodology and transcript provide a complete keyboard path. Enter and Space open disclosures. Announce changes to terminal result state once without shifting focus. Render transcripts as text and mark their language. Never announce another user's attempt.
- **Interaction and motion** Fetch the same attempt on reentry. Use WebSocket when available and poll detail after disconnect or missed frames. Stop at terminal status or route exit. Use discrete progress updates and disable transitions under reduced motion.
- **Platforms and QA** Use the same score and status semantics on Web, Android and Windows. Check controlled provider fixtures for valid, empty, 19-word, low-confidence and failed transcripts, filter events by attempt, and simulate a missed frame across replicas. Identify synthetic STT and rule-based clarity in methodology details for the current evaluation adapter.

```mermaid
stateDiagram-v2
  [*] --> CREATED
  CREATED --> UPLOADED: Audio accepted
  UPLOADED --> PROCESSING
  PROCESSING --> SCORED: Reliable evaluation
  PROCESSING --> REVIEW_REQUIRED: Inadequate transcript
  PROCESSING --> FAILED: Provider or evaluation failure
```

## 4. History

- **Goal and authorization** Give each authenticated learner access to their own attempts and their progress over time. FR-07 and FR-10.
- **Route and dependencies** `/historial`. WP-94 for session, WP-96 for attempts filtering/detail and WP-102 for the view.
- **Components and hierarchy** “Historial” heading, “Idioma” and “Estado” `Select` filters, attempt `Card` records with date and status `Badge`, result links and “Paginación”. Only valid scored attempts get score and rank labels.
- **Responsive** At 360 px use stacked descriptive cards and wrap pagination. At 768 px show compact rows or two narrow columns with shared filters. At 1280 px use a labeled data table or full-width list with a separate filter region. Date, language, state and available score remain present.
- **States and messages** Show loading placeholders with text. Distinguish “Todavía no tienes intentos” from “No hay intentos con estos filtros”. On network failure preserve filters and offer retry. Success displays only owner data. Session expiration removes private stale data and opens sign-in recovery.
- **Keyboard, focus and semantics** Use a list, or a table with caption and column headers. Label status changes with text. Give repeated result links an accessible name that distinguishes their attempt. Keep focus on filter controls, use a polite results summary for updates, and restore the relevant context when returning from details.
- **Interaction and motion** Change filters without layout jumps, retain query and page state on back navigation, and use static loading indicators under reduced motion.
- **Platforms and QA** Preserve logical navigation in all three clients. Verify ES/EN and status combinations, no scores for review/failed, filtered empty states, keyboard pagination and cross-owner isolation.

## 5. Login / Register / Profile

- **Goal and authorization** Authenticate through Keycloak, let the signed-in learner review entitlement, and edit only their own preferences. FR-01, FR-09 and FR-10.
- **Routes and dependencies** `/login`, `/registro`, `/perfil`. WP-94 for the IdP and current-user contract and WP-101 for session, roles and forms. WP-98 supports entitlement changes after valid test billing.
- **Components and hierarchy** Public login and registration intent with `Card`, heading and a `Button` for the IdP handoff. The IdP owns “Correo electrónico” and “Contraseña”. Profile has identity and plan `Badge`, language `Select`, retention `TextField`, weekly report `Checkbox`, Save and “Cerrar sesión” actions, and a `ToastRegion` for confirmation.
- **Responsive** At 360 px use a single column and separate sign-out from preference submit. At 768 px place identity above preferences in a centered panel. At 1280 px use two adjacent sections in reading order. Avoid presenting a second product-side credential form regardless of layout.
- **States and messages** Give redirect and profile loading meaningful status text. Handle expired token with sign-in recovery and an authorized return route. Show “Elige entre 1 y 30 días” for invalid retention and keep the form draft on recoverable saves. Report saved preferences and update plan from the API. Checkout start, export and deletion actions require approved contracts.
- **Keyboard, focus and semantics** Use labeled native preference controls. On validation failure focus the first invalid field or a concise error summary. On callback focus the destination heading. Keep errors and success in the same reading flow. The IdP form and password-manager behavior need independent accessibility QA.
- **Interaction and motion** Disable duplicate saves, leave tokens in memory, keep navigation functional while requests settle, and avoid decorative transitions with reduced motion.
- **Platforms and QA** Web uses approved browser redirects. Android and Windows need verified system-browser handoff and callbacks for their WebViews. Verify email sign-in and brokered Google sign-in once the realm supports it, along with registration, sign-out, token expiry, USER versus ADMIN, FREE versus DEMO_PREMIUM, initial defaults, 1/30 boundaries and 0/31 rejection.

## 6. Admin challenges

- **Goal and authorization** Let ADMIN users manage the challenge catalog. Authorize mutations in the API and gate the administrative UI. FR-02.
- **Route and dependencies** `/admin/retos`. WP-94 for role checks, WP-95 for search, detail and mutations, WP-103 for the administration screen.
- **Components and hierarchy** “Administrar retos” heading, “Nuevo reto” action, filters and paginated list, “Editar” actions, challenge `TextField`, `Select` and duration controls, destructive `Button` with a confirmation `Modal`, `Badge` for state and `ToastRegion` for outcomes.
- **Responsive** At 360 px use stacked list entries and full-width form fields. At 768 px allow two form columns where labels fit. At 1280 px use a table with headers and an adjacent or following form without changing focus order.
- **States and messages** Show loading, an empty catalog with creation action, and “Sin permiso” for a USER. Explain duplicate identifier `409` without clearing the draft, and accept only durations of 60–90 seconds. Confirm successful create, edit and removal, then refresh the public and admin views as applicable.
- **Keyboard, focus and semantics** Give per-row edit actions distinct accessible names. Use a semantic form and label every control. Focus the heading or first field when editing begins. When confirming removal, focus Cancel initially and restore focus to the next relevant row or “Nuevo reto” if the opener disappears. Announce mutation completion once.
- **Interaction and motion** Retain drafts on recoverable errors, disable repeat submission while pending, and use static busy text and confirmations under reduced motion.
- **Platforms and QA** Run identical role and validation checks on Web, Android and Windows. Verify direct-route denial, keyboard dialog behavior, duplicate ID, invalid duration and accessible recovery after removal.

## 7. Dashboard

- **Goal and authorization** Give learners an owner-scoped overview of progress and give ADMIN users an aggregate-only view. FR-07.
- **Route and dependencies** `/panel`. WP-94 for roles, WP-96 for attempt data, WP-98 for summaries, WP-103 for the frontend.
- **Components and hierarchy** “Panel” heading, personal summary `Card` values for total and recent attempts, average and best score, and current rank. Follow with score by date and fillers by language using descriptive labels and a data table. Use a labeled ADMIN view selector only for authorized users.
- **Responsive** At 360 px stack summary and table, using one column and text-first chart alternatives. At 768 px place summary cards in two columns. At 1280 px allow multiple compact summary columns and place charts next to their data when space allows. Do not hide metric labels on narrow screens.
- **States and messages** Use static labeled placeholders, “Todavía no hay evaluaciones con puntaje” for valid empty data and “No pudimos cargar el panel” for failure. Render null score or rank as unavailable. Show aggregates only after authorization and successful response.
- **Keyboard, focus and semantics** Use landmarks and ordered sections. Tables have captions and column headers. Any chart has a text summary and equivalent data. Keep focus on view switches while loading and announce once when new aggregates arrive. Avoid hover-only access to data.
- **Interaction and motion** Perform a single retry per explicit action, retain the selected view, and use nonanimated values and charts under reduced motion.
- **Platforms and QA** Validate owner isolation, ADMIN denial for USER, language-specific filler summaries, nullable score values and readable chart alternatives across all three clients.

```mermaid
flowchart LR
  Home["/"] --> Record["/retos/:challengeId/grabar"]
  Record --> Result["/intentos/:attemptId"]
  Result --> History["/historial"]
  History --> Result
  Home --> Dashboard["/panel"]
  Home --> Login["/login or /registro"]
  Login --> Profile["/perfil"]
  Dashboard -->|ADMIN| Admin["/admin/retos"]
```

## Pending decisions

- Replace historical upload-intent diagrams and the `COMPLETED` state in WP-118 after WP-96 integration and the WP-99/WP-103 screens. The current flow uses REST creation, multipart upload and `SCORED`; WP-95 catalog and detail services are already merged.
- Resolve the maximum recording behavior, supported audio formats per platform, and numeric precision of backend scoring before final QA. Separate the challenge target from the admitted upload boundaries.
- Verify WebSocket ingress through the Gateway, authorized origins and per-replica fallback. Core support alone does not establish cross-client connectivity.
- Confirm checkout initiation, provider event mapping and retention execution contracts. The UX provides truthful availability and confirmation states until those operations exist.
- Review the unavailable Jira section 0.2 against the supplied accessible labels. Manual reader, WebView, device permission and identity callback evidence remain pending.
