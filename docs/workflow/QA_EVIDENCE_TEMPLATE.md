# QA evidence template

Copy this template into the Jira issue or promotion PR. Replace every placeholder with observed data. Do not mark a row passed without an attached command output, log, screenshot or workflow URL.

## Candidate

| Field | Value |
| --- | --- |
| Jira issue | WP-XX |
| Candidate branch | `qa` / `main` |
| Commit SHA | `<sha>` |
| QA date | YYYY-MM-DD |
| Environment | local / GitHub-hosted / QA / PROD |
| QA endpoint | `https://<approved-ingress>` |
| Docker image tags/digests | `<repository:tag@sha256:...>` |
| Operator | Name |
| Reviewer | Name (different from operator) |

## Gate summary

| Gate | Result | Evidence |
| --- | --- | --- |
| Repository checks | PASS / FAIL / PENDING | workflow URL |
| React/TypeScript build and tests | PASS / FAIL / PENDING | workflow URL + local output |
| Java 21/Maven build and tests | PASS / FAIL / PENDING | workflow URL + local output |
| Tauri Windows compilation | PASS / FAIL / PENDING | workflow URL + exe/artifact |
| Docker Compose smoke | PASS / FAIL / PENDING | workflow URL + smoke output |
| QA acceptance | ACCEPTED / REJECTED / BLOCKED | Jira comment |
| Instructor release approval | GRANTED / PENDING / NOT REQUESTED | link/date |

## Surface evidence

### Web

- URL/environment:
- Browser and viewport:
- Flows executed: registration/login, catalog, 60–90 second challenge, Spanish Free, English Premium demo, score breakdown, history, privacy/ownership
- Commands:
- Observed result:
- Screenshots/logs:
- Defects/limitations:

### Android

- Device/emulator and Android version:
- APK/application ID:
- Flows executed:
- Commands:
- Observed result:
- Logcat/screenshots:
- Defects/limitations:

### Desktop

- Windows version and architecture:
- Window title and size:
- Shared React UI integrated: yes / no (placeholder)
- Installer executed: yes / no
- Commands:
- Observed result:
- Screenshots/logs:
- Defects/limitations (signing, auto-update, uninstall):

### Gateway

- Base URL/port:
- `GET /api/v1/challenges` status and catalog size:
- Schema validation result:
- `GET /api/v1/instance` status:
- CORS/auth behavior observed:
- Commands:
- Raw output:
- Defects/limitations:

### Load balancer

- Load balancer: local Nginx / AWS ALB / other
- Requests sent:
- `core-a` observations:
- `core-b` observations:
- Both replicas observed: yes / no
- Commands/output:
- Defects/limitations (local evidence does not prove production HA):

### PostgreSQL

- Service/container:
- Database and user (no passwords):
- Migration/table check:
- Query and observed row counts:
- Persistence after restart: yes / no / not tested
- Commands/output:
- Defects/limitations:

## Security and privacy checks

- [ ] No credentials, tokens, personal audio/transcripts or private documents in evidence.
- [ ] Authorization/ownership checked for user records and retrieval.
- [ ] CORS and exposed ports match the approved baseline.
- [ ] Stripe remained in test mode and no live charge occurred.
- [ ] Known security gaps are recorded, not hidden.

## Verdict

- QA verdict: ACCEPTED / REJECTED / BLOCKED
- Accepted commit SHA:
- Conditions or follow-up Jira issues:
- Instructor approval reference (required for `main`):
- Limitations explicitly excluded from this evidence:

## Sprint 2 required deployment evidence

- Candidate SHA and exact-SHA CI / Compose run:
- Docker Hub manifest and immutable digest references for web, core and gateway:
- Approved EC2 QA ingress and architecture:
- PostgreSQL migration and container replacement evidence:
- Web, Android and Windows connectivity on EC2:
- Missing P0 modules / blocked evidence and owners:
- QA peer approval and instructor production approval:
