# Sprint 3 product acceptance criteria

## Evidence and baseline

These scenarios specify the product contract for WP-117 and use synthetic fixtures only. The integration reference is `origin/develop` at `0e2c822`, which includes WP-95. [OpenAPI](../api/openapi.json) describes the Sprint 3 API. The [Core README](../../apps/api/core/README.md) adds the WebSocket authentication and billing rules. Endpoint paths below are absolute. Frontend paths refer to planned WP-99 through WP-103 screens.

- **Source present** means the relevant behavior or supporting code is visible in the integration baseline. The scenario still needs execution with its dependencies.
- **Integration pending** means an endpoint, database dependency, frontend screen, platform permission flow or provider setup is unavailable or unverified on this baseline.
- **Contract pending** means the scenario needs a product or API decision before it can have an executable protocol contract.

WP-94, WP-95, WP-97 and WP-98 are merged. WP-95 supplies challenge search, detail, CRUD and duplicate handling with the V3 challenge expansion; its controller, service, migration and unit tests are present, while browser QA and the administrative UI remain pending. WP-96 is not merged in this baseline: the attempt and audio endpoints listed in OpenAPI have no matching controllers, services or persistence, and the attempt migration is absent, so those scenarios remain integration-pending. WP-97 uses a deterministic stand-in for STT and rule-based clarity. WP-98 dashboard queries require attempt data. WP-99 through WP-103 end-to-end flows, deployed provider behavior and device evidence were not executed as part of WP-117. Expected evidence below is for QA and must use redacted, synthetic data.

## FR-01 · Identity and profiles

### S3-AC-01 · Sign in and initialize the profile

- **Traceability** FR-01 · WP-94, WP-101.
- **Fixture and preconditions** Configured test Keycloak client with an allowed redirect URI and a new account `learner-a@example.test` with role USER. Exercise realm email sign-in and repeat with an approved brokered Google test identity when the broker is configured.
- **Given** the learner is signed out and has no profile preferences yet.
- **When** they sign in through Authorization Code with PKCE and the client loads the current profile.
- **Then** the session exposes the authenticated subject, role USER and plan FREE. The initial preferences are ES, 7 days of audio retention and a weekly report that is off. Repeated profile reads preserve those preferences. Tokens remain in memory.
- **Contract** Keycloak OIDC and `GET /api/v1/me`.
- **Evidence** Redacted OIDC flow trace for each available sign-in path, two profile responses showing the same preferences, and storage inspection.
- **Status** Source present for profile initialization. Integration pending for IdP and frontend flow.

### S3-AC-02 · Register and end the session

- **Traceability** FR-01 · WP-94, WP-101.
- **Fixture and preconditions** Test realm registration enabled, an unused synthetic address and an authorized return route.
- **Given** the learner opens `/registro` with no active session.
- **When** they complete registration through Keycloak, sign in and later choose sign out.
- **Then** the product obtains identity from the authorized IdP session. On sign-out it clears its in-memory identity and stops showing protected data. A return to a protected route requires authentication.
- **Contract** Keycloak registration and OIDC, `GET /api/v1/me`, frontend session lifecycle.
- **Evidence** Browser trace covering registration, signed-in profile, sign-out and protected-route reentry.
- **Status** Integration pending. Realm registration configuration and frontend behavior need verification.

### S3-AC-03 · Recover from an expired token

- **Traceability** FR-01 · WP-94, WP-101.
- **Fixture and preconditions** Synthetic expired test token and a previously visible personal profile.
- **Given** the client has an expired session in memory.
- **When** it requests a protected resource and receives `401`.
- **Then** it stops showing protected data, explains that the session expired and provides sign-in recovery. It does not retry indefinitely with the expired token or expose authentication details.
- **Contract** `GET /api/v1/me`, Bearer authentication and `401`.
- **Evidence** Redacted `401` trace plus the visible recovery path without stale data.
- **Status** Source present for resource-server authentication. Frontend integration pending.

### S3-AC-04 · Deny a learner access to administration

- **Traceability** FR-01 · WP-94, WP-95, WP-98, WP-101, WP-103.
- **Fixture and preconditions** Signed-in USER account without ADMIN, one synthetic challenge and its mutation form fixture.
- **Given** the learner can read the public catalog.
- **When** they open `/admin/retos` directly or request a protected challenge mutation or admin summary.
- **Then** the frontend presents “Sin permiso” and hides mutation actions. The API denies the authorized USER with `403` and no challenge data changes.
- **Contract** ADMIN-only challenge mutations under `/api/v1/challenges` and `GET /api/v1/admin/dashboard/summary`.
- **Evidence** Frontend guard trace, redacted `403` responses and unchanged fixture data.
- **Status** Source present for role guards, admin summary authorization and ADMIN-only challenge mutations. Frontend integration pending.

## FR-02 · Challenge catalog

### S3-AC-05 · Preserve the legacy catalog

- **Traceability** FR-02 · WP-95, WP-99.
- **Fixture and preconditions** Unmodified Sprint 2 seed database with its three Spanish challenges.
- **Given** a visitor opens the catalog without filters.
- **When** the legacy catalog is requested.
- **Then** the existing three ES records are available on that seed fixture and each duration is within 60–90 seconds. Existing consumers retain the array response.
- **Contract** `GET /api/v1/challenges`.
- **Evidence** Response and shell render against the seed fixture.
- **Status** Legacy endpoint and seed are present. Browser QA was not executed in WP-117.

### S3-AC-06 · Search, filter, sort and paginate

- **Traceability** FR-02 · WP-95, WP-99.
- **Fixture and preconditions** Seed ES and EN records with multiple difficulties, objectives and titles. Prepare a query matching multiple pages and one with no matches.
- **Given** the catalog has searchable records.
- **When** the learner combines text, language, difficulty and objective, changes ordering and moves to the next page.
- **Then** results respect the selected filters and pagination. Empty results offer a way to clear filters. An invalid sort receives a recoverable `400` and the client retains usable controls.
- **Contract** `GET /api/v1/challenges/search` with `q`, `language`, `difficulty`, `objective`, `sort`, `page` and `size`.
- **Evidence** Request sequence and filter, page, empty and invalid-sort examples.
- **Status** Backend search, filtering, sorting and pagination source is present in WP-95. Browser QA and the WP-99 catalog integration remain pending.

### S3-AC-07 · Open a challenge and handle a missing record

- **Traceability** FR-02 · WP-95, WP-99, WP-100.
- **Fixture and preconditions** One existing synthetic ES identifier and one unused identifier of the same contract type.
- **Given** a learner chooses “Practicar” or opens a direct recording link.
- **When** the client loads the requested challenge.
- **Then** the learner sees the correct title, language and duration for an existing challenge. A missing identifier produces a recoverable missing-resource state with a return to the catalog.
- **Contract** `GET /api/v1/challenges/{id}` and `/retos/:challengeId/grabar`.
- **Evidence** Valid and `404` responses and matching UI states.
- **Status** Challenge detail source is present in WP-95. The recording screen and integrated evidence remain pending.

### S3-AC-08 · Create, edit and remove a challenge as ADMIN

- **Traceability** FR-02 · WP-95, WP-103.
- **Fixture and preconditions** ADMIN account and disposable ES challenge “A new campus idea” with a 75-second duration.
- **Given** the admin has entered valid challenge data.
- **When** they create, edit and confirm removal of the disposable challenge.
- **Then** each operation updates the administrative list and public visibility according to the API contract. The UI names the selected challenge in the confirmation.
- **Contract** `POST /api/v1/challenges`, `PUT /api/v1/challenges/{id}`, `DELETE /api/v1/challenges/{id}`.
- **Evidence** Responses, before and after catalog data, and confirmation focus trace.
- **Status** Challenge CRUD source is present in WP-95. The administrative UI on WP-103 and integrated evidence remain pending.

### S3-AC-09 · Reject duplicate identifiers and invalid durations

- **Traceability** FR-02 · WP-95, WP-103.
- **Fixture and preconditions** ADMIN account, an existing synthetic identifier, an approved fixture that triggers duplicate assignment, and candidate durations of 59 and 91 seconds.
- **Given** a challenge already owns the identifier.
- **When** QA exercises the duplicate assignment mechanism and the admin submits a separate draft with an out-of-range duration.
- **Then** the duplicate returns `409` under the Sprint 3 contract and neither invalid submission overwrites the existing record. The UI explains the conflict and identifies fields that need correction.
- **Contract** ADMIN challenge mutations under `/api/v1/challenges`, duration 60–90 seconds. The merged `ChallengeRequest` accepts an optional lowercase slug `id` on create; creating an existing identifier raises a duplicate error mapped to `409`. Updates take the identifier from the path. OpenAPI still needs the request `id` and the `409` response documented.
- **Evidence** Duplicate and duration failure trace, field errors and unchanged state.
- **Status** Duration validation and duplicate `409` handling are present in WP-95 source with unit tests. Integrated API evidence and the OpenAPI `409` alignment remain pending.

## FR-03 · Recording

### S3-AC-10 · Withhold consent before requesting the microphone

- **Traceability** FR-03 · WP-100.
- **Fixture and preconditions** Signed-in learner, valid sample challenge, unchecked consent and a microphone permission spy.
- **Given** the learner has not accepted “Acepto que mi voz se grabe para recibir retroalimentación”.
- **When** they try to start recording through keyboard or pointer.
- **Then** recording stays gated and no microphone permission request, capture, attempt creation or audio upload occurs.
- **Contract** `/retos/:challengeId/grabar`, affirmative frontend consent gate.
- **Evidence** Disabled action and zero microphone and network calls.
- **Status** Integration pending on WP-100.

### S3-AC-11 · Handle denied microphone permission

- **Traceability** FR-03 · WP-100.
- **Fixture and preconditions** Valid challenge, accepted consent and test browser or device configured to deny microphone permission.
- **Given** the learner chooses “Permitir micrófono”.
- **When** the platform denies the request.
- **Then** the screen announces “No pudimos acceder al micrófono”, offers settings guidance or retry, and leaves capture, submission and the active timer stopped.
- **Contract** Platform permission API and the recording route. No upload should occur.
- **Evidence** Permission denial trace, focus recovery and zero attempt or audio requests.
- **Status** Integration pending on WP-100 and platform QA.

### S3-AC-12 · Record and submit valid audio

- **Traceability** FR-03 · WP-96, WP-100, WP-102.
- **Fixture and preconditions** Signed-in learner, accepted consent, allowed permission, an independently generated 75-second fixture below 10 MB and a fresh UUID key.
- **Given** the learner starts and stops capture, then confirms sending the preview.
- **When** the client creates the attempt and uploads its audio.
- **Then** there is one owner-scoped attempt. Creation returns its identifier, the multipart upload is accepted for processing and the result view starts checking the same attempt. Audio remains private.
- **Contract** `POST /api/v1/attempts` with a UUID `Idempotency-Key`, then `PUT /api/v1/attempts/{id}/audio` with `file` and `durationMs`.
- **Evidence** Redacted test fixture metadata, request order, accepted upload and matching attempt identifier.
- **Status** Integration pending on WP-96, WP-100 and WP-102.

### S3-AC-13 · Warn about a short recording and let the learner submit

- **Traceability** FR-03 · WP-96, WP-97, WP-100, WP-102.
- **Fixture and preconditions** Consent and permission granted, a valid 55-second synthetic upload below 10 MB, with a usable transcription fixture.
- **Given** a stopped recording is below 60 seconds and satisfies the upload limits.
- **When** the learner chooses “Enviar grabación” and confirms the short recording warning.
- **Then** “Tu grabación durará menos de 60 s y reducirá tu puntaje de duración” is presented before submission. The upload can proceed and the backend applies the duration penalty, giving a duration component of 90 at 55 seconds.
- **Contract** WP-96 upload accepts 1,000–180,000 ms. WP-97 sets the duration component.
- **Evidence** Warning and confirmation trace, accepted upload and backend duration component.
- **Status** Source present for the duration scorer. Actual upload and UX integration pending.

### S3-AC-14 · Deduplicate attempt creation

- **Traceability** FR-03 · WP-96, WP-102.
- **Fixture and preconditions** Same authenticated synthetic subject, challenge, payload and UUID key for two requests.
- **Given** creation succeeds once.
- **When** the client retries the same creation request with the same `Idempotency-Key`.
- **Then** the response identifies the existing attempt rather than creating a second one. OpenAPI describes a first `201` and replay `200`.
- **Contract** `POST /api/v1/attempts`, UUID `Idempotency-Key`.
- **Evidence** Both response identifiers and one resulting attempt in the owner list.
- **Status** Documented contract. Integration pending on WP-96 and WP-102.

### S3-AC-15 · Recover from a network failure without another attempt

- **Traceability** FR-03 · WP-96, WP-102.
- **Fixture and preconditions** Synthetic captured audio, a UUID key, a simulated timeout after the server receives the create request, and a second test with a lost upload response.
- **Given** the client has a recording ready and is sending it.
- **When** a request fails or times out and the learner chooses “Reintentar”.
- **Then** the UI recovers in memory. Create retry reuses the key and payload. For an ambiguous upload outcome the client checks the same attempt and follows progress if the audio was accepted. If it remains `CREATED`, reconcile the previous request before retrying that upload. A `CREATED` read alone does not prove that an in-flight request has stopped.
- **Contract** `POST /api/v1/attempts`, `GET /api/v1/attempts/{id}`, and multipart `PUT /api/v1/attempts/{id}/audio`.
- **Evidence** Fault-injection trace with one attempt and no repeated upload after acceptance.
- **Status** Integration pending. WP-96 must confirm retry safety after an ambiguous upload response.

### S3-AC-16 · Enforce upload size and duration limits

- **Traceability** FR-03 · WP-96, WP-100, WP-102.
- **Fixture and preconditions** Owner attempt in `CREATED`, synthetic oversized file, and duration fixtures of 999 and 180,001 ms.
- **Given** these files or durations exceed the supported boundaries.
- **When** the client or API validates a multipart upload.
- **Then** the user sees a specific size or duration message, evaluation does not start, and the UI can recover with a new valid recording. The size limit is 10 MB, distinct from the target duration of the challenge.
- **Contract** `PUT /api/v1/attempts/{id}/audio`, 10 MB and inclusive 1,000–180,000 ms.
- **Evidence** Client validation and server rejection trace for synthetic boundary violations.
- **Status** Integration pending on WP-96 and frontend validation.

## FR-04 · Evaluation

### S3-AC-17 · Present the official result

- **Traceability** FR-04 · WP-97, WP-102.
- **Fixture and preconditions** Owner attempt with duration 75.0 seconds, reliable synthetic transcript, zero confirmed fillers and all three clarity marks equal to 1.
- **Given** the attempt is uploaded with valid evidence for all components.
- **When** the evaluation succeeds and the owner opens the result.
- **Then** the result is `SCORED`, with total 100 and Diamond. The UI uses the server-issued score, explains the 30/40/30 breakdown, and presents the official tip and available methodology. The client does not recalculate or reround the score.
- **Contract** WP-97 scoring and `GET /api/v1/attempts/{id}`.
- **Evidence** Synthetic scorer fixture, scored attempt response and “Puntaje total” and “Cómo se evaluó” states.
- **Status** Evaluation source is present. Result delivery and integrated UI pending.

### S3-AC-18 · Require review for an empty transcript

- **Traceability** FR-04 · WP-97, WP-102.
- **Fixture and preconditions** Uploaded test attempt and provider fixture with an empty or whitespace-only transcript.
- **Given** transcription returns no usable text.
- **When** evaluation validates the transcript.
- **Then** the status is `REVIEW_REQUIRED`. No score row or rank is produced. The results screen explains that the attempt needs review.
- **Contract** WP-97 reliability gate and `GET /api/v1/attempts/{id}`.
- **Evidence** Controlled provider fixture, terminal status and absence of score and rank.
- **Status** Reliability gate is present in source. End-to-end review state pending.

### S3-AC-19 · Require review for fewer than 20 words

- **Traceability** FR-04 · WP-97, WP-102.
- **Fixture and preconditions** Uploaded test attempt with a synthetic 19-word transcript, confidence 0.9 and suitable audio metadata.
- **Given** the transcript is nonempty but too short.
- **When** evaluation checks word count.
- **Then** the status is `REVIEW_REQUIRED`, with no score and no rank. The learner can return to practice.
- **Contract** WP-97 minimum of 20 words and the attempt detail contract.
- **Evidence** Exact 19-word fixture, terminal status and absence of score and rank.
- **Status** Reliability gate is present in source. Integrated verification pending.

### S3-AC-20 · Require review for low STT confidence

- **Traceability** FR-04 · WP-97, WP-102.
- **Fixture and preconditions** At least 20 synthetic words, confidence 0.59 and valid duration.
- **Given** the provider reports confidence below 0.6.
- **When** evaluation validates confidence.
- **Then** the status is `REVIEW_REQUIRED`, with no score and no rank. The interface does not portray an evaluation failure as a low learner score.
- **Contract** WP-97 confidence gate and the attempt detail contract.
- **Evidence** Provider confidence fixture and result state with no numeric score.
- **Status** Confidence gate is present in source. Integrated verification pending.

### S3-AC-21 · Fail safely when transcription fails

- **Traceability** FR-04 · WP-97, WP-102.
- **Fixture and preconditions** Authorized uploaded test attempt and STT adapter fixture that throws a provider error.
- **Given** assessment is processing.
- **When** the STT provider fails.
- **Then** the attempt becomes `FAILED` with no score or rank. The UI shows “No pudimos evaluar tu audio” and a return to practice without exposing provider details.
- **Contract** WP-97 state transitions and the attempt detail contract.
- **Evidence** Controlled failure, terminal status and sanitized client feedback.
- **Status** Failure path is present in source. Runtime and UI integration pending.

### S3-AC-22 · Fall back from real-time delivery to REST

- **Traceability** FR-04 · WP-96, WP-98, WP-102.
- **Fixture and preconditions** Owner and second test subject. An attempt progresses through `UPLOADED`, `PROCESSING` and a terminal status. Simulate a missed frame or a connection to another replica.
- **Given** the client is following its own attempt and sends the initial `{"type":"auth","token":"<jwt>"}` frame within five seconds of connecting.
- **When** real-time updates stop arriving or the socket cannot be reached.
- **Then** the client polls attempt detail after disconnect or sustained silence, stops polling on a terminal state or route exit, and handles only `attemptId`, `status` and `progress` frames that match the active attempt. A `4401` close requires session recovery. The other subject sees no owner frame or private payload.
- **Contract** `/ws/attempts` initial-message authentication and `GET /api/v1/attempts/{id}` fallback.
- **Evidence** One-replica delivery, forced fallback, terminal stop and separate non-owner connection trace.
- **Status** Core handler is present. Gateway WebSocket routing, attempts integration and frontend behavior are pending.

## FR-07 · Progress

### S3-AC-23 · Read personal history with filters and pagination

- **Traceability** FR-07 · WP-96, WP-102.
- **Fixture and preconditions** Owner fixtures for ES, EN and multiple evaluation states, a second user with a different record and a query with no matches.
- **Given** the authenticated learner opens “Historial”.
- **When** they filter by language and status, move between pages and open one result.
- **Then** only their matching attempts are listed. Empty pages have a clear recovery action. Unscored attempts show status and availability instead of a zero score.
- **Contract** `GET /api/v1/attempts`, `GET /api/v1/attempts/{id}` and `/historial`.
- **Evidence** Owner-scoped pages, filter and pagination state, and matching result navigation.
- **Status** Integration pending on WP-96 and WP-102.

### S3-AC-24 · Present personal dashboard data and empty scores

- **Traceability** FR-07 · WP-96, WP-98, WP-103.
- **Fixture and preconditions** One synthetic account with scored attempts in both languages and another with no scored attempts.
- **Given** an authenticated learner opens “Panel”.
- **When** the personal summary is loaded for each account.
- **Then** valid aggregates and their labels are available, fillers remain language-specific, and nullable score or rank fields have an empty state. Trend data has a keyboard-readable table.
- **Contract** `GET /api/v1/dashboard/summary` and `/panel`.
- **Evidence** Scored and unscored summaries, rendered data table and screen-state checks.
- **Status** Summary source is present. The attempt data source and dashboard screen remain integration dependencies.

### S3-AC-25 · Present aggregate-only admin dashboard data

- **Traceability** FR-07 · WP-94, WP-96, WP-98, WP-103.
- **Fixture and preconditions** ADMIN test user and synthetic aggregate data across users, statuses and languages.
- **Given** the admin chooses the administrative panel view.
- **When** the admin summary responds.
- **Then** the interface shows aggregate counts and score summaries. It exposes no raw audio, transcript or other user's individual attempt from this view.
- **Contract** `GET /api/v1/admin/dashboard/summary`, ADMIN authorization and `/panel`.
- **Evidence** Aggregate payload inspection, admin view and accessible data table.
- **Status** Controller and aggregate DTO are present. Data and frontend integration pending.

## FR-09 · Premium test checkout

### S3-AC-26 · Apply a valid test completion

- **Traceability** FR-09 · WP-94, WP-98.
- **Fixture and preconditions** Synthetic FREE profile, approved test signing fixture, distinct event ID and `livemode: false`.
- **Given** the test billing handler receives a valid signed `checkout.session.completed` event for the test subject.
- **When** it verifies and processes the event.
- **Then** the account becomes DEMO_PREMIUM and the next profile read reports that plan. Once catalog and attempt creation are integrated, QA verifies that the refreshed demo entitlement enables EN practice. There are no real charges.
- **Contract** `POST /api/v1/webhooks/billing` and `GET /api/v1/me`.
- **Evidence** Redacted webhook response and entitlement change for exactly one synthetic subject.
- **Status** Webhook and profile source are present. Test provider and database integration remain to be exercised.

### S3-AC-27 · Reject invalid or live webhook events

- **Traceability** FR-09 · WP-98.
- **Fixture and preconditions** Synthetic FREE account, a mismatched HMAC fixture and a separate live-mode fixture.
- **Given** the test handler is configured.
- **When** an invalid signature or a live-mode event is received.
- **Then** the request receives a generic `400` and no entitlement changes. Signature details and signing secrets stay private.
- **Contract** `POST /api/v1/webhooks/billing`, test-only signed requests.
- **Evidence** Redacted responses and unchanged entitlement.
- **Status** Validation source and test definitions are present. QA integration pending.

### S3-AC-28 · Ignore a repeated webhook event

- **Traceability** FR-09 · WP-98.
- **Fixture and preconditions** A synthetic completed event already accepted for one test user, with the same ID and a valid delivery signature on replay.
- **Given** the provider repeats the event.
- **When** Core processes the duplicate ID.
- **Then** the result is `duplicate` and the event does not advance or duplicate the entitlement change.
- **Contract** `POST /api/v1/webhooks/billing`, persisted event ID deduplication.
- **Evidence** Processed and duplicate responses and one entitlement update.
- **Status** Deduplication source is present. Persistence and provider replay integration pending.

### S3-AC-29 · Gate the start of the demonstration checkout

- **Traceability** FR-09 · WP-94, WP-98, WP-101.
- **Fixture and preconditions** Synthetic FREE learner and an EN practice entry, without any checkout initiation contract configured.
- **Given** the learner can read their current FREE plan.
- **When** they view or choose a Premium demonstration entry point.
- **Then** the UI identifies the demo restriction. It cannot claim payment or upgrade from a client redirect. Enable checkout initiation only after its approved test-mode contract exists. Confirm server-side EN attempt authorization before accepting the entitlement flow.
- **Contract** `GET /api/v1/me` for entitlement. Checkout initiation contract pending.
- **Evidence** Gate test with a synthetic FREE profile, and a later end-to-end evidence plan once the initiation contract is approved.
- **Status** Contract pending for checkout initiation and for the server-side EN authorization contract.

## FR-10 · Privacy controls

### S3-AC-30 · Save permitted privacy preferences

- **Traceability** FR-10 · WP-94, WP-101.
- **Fixture and preconditions** Signed-in synthetic account with ES, 7 days and weekly report off.
- **Given** the owner edits profile preferences.
- **When** they save retention at 1 day, then at 30 days, and make an explicit weekly report choice.
- **Then** both boundary values persist, preferences remain scoped to the owner, and the account reflects the saved controls after reload. The UI describes preference storage separately from deletion execution.
- **Contract** `PUT /api/v1/me/preferences` and `GET /api/v1/me`.
- **Evidence** Updated responses, reload and a different user's unaffected profile.
- **Status** Preference validation and storage are present in source. UI and retention execution are pending.

### S3-AC-31 · Reject an out-of-range retention setting

- **Traceability** FR-10 · WP-94, WP-101.
- **Fixture and preconditions** Synthetic user with 7 days saved and proposed values of 0 and 31 days.
- **Given** the user edits the retention control.
- **When** an invalid value is attempted through the UI and sent in a direct API fixture.
- **Then** the UI identifies the 1–30 day range, the API returns `400`, and the previously saved value remains available.
- **Contract** `PUT /api/v1/me/preferences` and `GET /api/v1/me`.
- **Evidence** Both rejected boundary cases and persisted prior value.
- **Status** Server constraints are present in source. UI and integrated evidence pending.

### S3-AC-32 · Deny cross-user attempt and audio access

- **Traceability** FR-10 · WP-96, WP-98, WP-102.
- **Fixture and preconditions** Two separate USER accounts, one owner attempt with synthetic audio and transcription, and an attempt identifier known to the non-owner fixture.
- **Given** USER B does not own USER A's attempt.
- **When** B lists attempts, requests A's detail, attempts to upload to A's attempt, or listens for its status events.
- **Then** B's list omits A's attempt, detail and upload return `404`, and A's frames, audio and transcript remain private. The response does not disclose that the target exists.
- **Contract** `GET /api/v1/attempts`, `GET /api/v1/attempts/{id}`, `PUT /api/v1/attempts/{id}/audio`, and `/ws/attempts`.
- **Evidence** Redacted two-user REST and WebSocket traces with absence of private payload.
- **Status** Core WebSocket ownership filtering is present. REST ownership and storage integration pending.

### S3-AC-33 · Represent data lifecycle controls accurately

- **Traceability** FR-10 · WP-94, WP-96, WP-101.
- **Fixture and preconditions** Owned synthetic audio at its configured expiry time, and a separate synthetic owner asking to download or delete data.
- **Given** the account has a saved retention preference.
- **When** audio expires or the user asks for download or deletion.
- **Then** the UI communicates the current preference and confirmed status without promising a completed deletion, export or exact backup window. Future QA verifies actual expiry and any user-triggered lifecycle operation after their contracts are approved.
- **Contract** `GET /api/v1/me` for the retention preference. Cleanup, download and deletion interfaces are pending.
- **Evidence** Preference response and UI states today. Future lifecycle event and private storage evidence after integration.
- **Status** Contract and integration pending for lifecycle operations.

## Evaluation contract

The official backend formula uses `D = max(0, 100 − 2 × max(0, 60 − seconds, seconds − 90))`, `F = max(0, 100 − 12 × fillersPer100)`, and `C = 100 × (0.40 × mainIdea + 0.35 × example + 0.25 × closing)`. The total is round-half-up of `0.30 × D + 0.40 × F + 0.30 × C`, bounded to 0–100. Clarity marks are 0, 0.5 or 1. Empty transcript, fewer than 20 words or confidence below 0.6 produces `REVIEW_REQUIRED`. STT failure produces `FAILED`. Both outcomes omit an official score and rank.

## Pending decisions and contract reconciliation

| Area | Sprint 3 interpretation and follow-up |
| --- | --- |
| Upload flow | The [Master Specification](../requirements/SkillCheck_Master_Specification.md) and [WP-20 historical flow](../sprint-1/WP-20_System_Architecture_and_Flow_Diagrams.md) describe upload intents. WP-96 specifies idempotent REST creation followed by multipart upload. WP-118 can reconcile the historical narrative after integration. |
| Attempt lifecycle | Sprint 1 uses `COMPLETED` and proposes additional intermediate and failure states. Sprint 3 uses `CREATED → UPLOADED → PROCESSING → SCORED or REVIEW_REQUIRED or FAILED`. Client loading and offline states are separate from the attempt enum. |
| OpenAPI versus baseline | OpenAPI and the Core README list WP-95/WP-96 routes. WP-95 is implemented at `0e2c822` with the V3 expansion and a `409` duplicate response; the OpenAPI `Challenge` still declares a UUID `id`, the request schema omits the optional create `id`, and POST `/api/v1/challenges` does not document `409`. WP-96 attempt and audio controllers, services and migrations remain absent. The legacy catalog returns the seed slugs `intro`, `project` and `interview`, now including `difficulty`, `objective` and `active`. Reconcile the slug/UUID representation and the duplicate response contract, then gather integrated evidence after the WP-96 merge. |
| Score precision | The current Java scorers round individual components before combining them. The stated formulas specify final rounding and do not explicitly define intermediate precision. Confirm the intended numerical contract with WP-97. The client consumes the returned score without recomputation. |
| Provider readiness | Verify assessment with the approved STT provider before claiming genuine transcription. Keycloak broker and registration settings also require realm evidence, including Google sign-in if enabled for the product. |
| WebSocket ingress | Core provides `/ws/attempts` and delivers events in memory per replica. The current Gateway route matches `/api/v1/**` only. Browser and WebView origins, WebSocket ingress and the REST fallback need integrated verification. |
| Billing | WP-98 defines a test webhook and entitlement update. The Core contract uses `X-SkillCheck-Signature` and an adapted event shape. Sprint 1 refers to native Stripe delivery and session creation. Confirm provider mapping and checkout initiation before enabling that action. |
| Privacy lifecycle | Preference persistence is covered by WP-94. Expiry enforcement, download, deletion and backup timing need approved contracts and deployment evidence. |
| Accessible copy | Jira section 0.2 was unavailable. Use the supplied and repository-verifiable names documented in the shared locale resources until the original specification can be checked. |
