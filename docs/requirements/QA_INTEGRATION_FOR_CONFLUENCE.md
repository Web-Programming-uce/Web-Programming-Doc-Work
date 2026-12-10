# Sprint 3 QA integration change handoff

The local candidate starts from repository `origin/develop` at `b33347f1227678c69acf6e5d705dd36fb08fb233`. Record the committed and reviewed SHA when OpenCode publishes the integration issue. [Repository QA runbook](../workflow/SPRINT3_QA_INTEGRATION.md)

1. Read the current authoritative Confluence Master and record its version. Check whether WP-118's historical Sprint 3 record has already been synchronized. Reconcile overlapping edits with the Product Owner and Architecture owner.
2. In **13. Delivery update — Sprint 3 reconciliation**, append the following subsection after §13.3. Preserve the earlier discrepancy audit and R01–R26. Adapt the repository-relative runbook link to the exact reviewed GitHub revision.
3. Record remaining decisions and pending proof in the Jira work item. Use the exact promoted SHA and evidence for any changes to the compliance status. These local implementation notes carry no QA approval.

```markdown
## 13.4 Sprint 3 QA integration candidate

The contract register above records the earlier WP-118 audit. The local stabilization candidate based on `b33347f1227678c69acf6e5d705dd36fb08fb233` implements the following changes. Promotion remains subject to exact-SHA reviews, external environment configuration and platform acceptance.

- **S3-03 to S3-05:** The API contract uses string challenge identifiers, requires the creation slug, and documents the duplicate-ID `409`.
- **S3-06, S3-09 and S3-17:** PostgreSQL serializes competing audio uploads. After an ambiguous response the client checks owned attempt state before retrying. Audio expiry uses the saved preference at upload and preserves attempt and score metadata. Temporary audio is reconciled on shared storage, and V8 validates score-to-attempt integrity after a reviewed migration from prior database states. Retroactive changes and learner download/deletion contracts remain pending.
- **S3-08 and S3-16:** `DEMO_PREMIUM` is enforced at EN practice creation and upload. Owned detail exposes persisted score, evidence and methodology for SCORED attempts with an available result. The product marks synthetic evaluation visibly and leaves the scoring precision decision open.
- **S3-12 to S3-15:** The product adopts the shared UI and persistent theme. The edge routes WebSocket updates. Authenticated sessions expire with their JWT. PostgreSQL-backed REST polling converges when an update is processed on another replica. Product browser verification and native/assistive-technology acceptance are recorded separately.

The protected web build and runtime require a consistent OIDC issuer and public client. Android and Windows open the system browser for Authorization Code with PKCE using separate public clients. Android receives an exact private-scheme callback and Windows binds an IPv4 loopback listener before launch. The adapters validate the callback state and issuer and verify signed ID tokens before starting a session. QA and production require authorized TLS identity endpoints, exact redirects and WebView origins, and authenticated platform acceptance on the candidate builds. [QA integration runbook](../workflow/SPRINT3_QA_INTEGRATION.md)
```

Schedule no promotion until the approved platform client registrations, native end-to-end acceptance on the candidate builds and the remaining required QA verification are available. Preserve the pending approval for scoring precision, user-driven data rights, native Stripe and academic modules. [Confluence Master](https://uce-group-webprogramming.atlassian.net/wiki/spaces/WPS/pages/295265)
