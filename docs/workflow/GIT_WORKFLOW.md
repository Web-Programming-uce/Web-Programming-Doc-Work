# GitHub Repository & Collaboration Workflow

**Project:** SkillCheck — Improvement and Discovery of Soft Skills
**Repository:** https://github.com/Web-Programming-uce/Web-Programming-Doc-Work
**Status:** Mandatory three-branch team working agreement (02 December 2026)
**Scope:** Shared team ownership; applies to all contributors and development agents.

## 1. Source of truth and traceability

- **Confluence Master Specification:** requirements, business rules, architecture baseline and approved decisions. https://uce-group-webprogramming.atlassian.net/wiki/spaces/WPS/pages/295265
- **Jira:** one issue per planned unit of work, assignee, review status, sprint, evidence and acceptance criteria. https://uce-group-webprogramming.atlassian.net/jira/software/projects/WP
- **GitHub:** version-controlled code, CI configuration, documentation snapshots and PR discussions.
- Link every PR to its Jira key and link merged evidence back to Jira.
- Architectural or business-rule changes need an ADR and a coordinated Master Specification update.

## 2. Three-branch workflow

```text
issue branch -> develop -> qa -> main
```

| Branch | Purpose | Accepts |
| --- | --- | --- |
| `develop` | Daily integration | Reviewed issue PRs from short-lived Jira branches; applicable build/unit checks |
| `qa` | Integration testing/validation | Reviewed promotion PRs from `develop` only; functional/integration/platform evidence |
| `main` | Production | Release PRs from `qa` only after QA acceptance and explicit instructor approval |

1. Fetch current `origin/develop` and create `feat/WP-XX-topic`, `fix/WP-XX-topic`, `docs/WP-XX-topic`, `test/WP-XX-topic` or `chore/WP-XX-topic`.
2. Make the smallest change that meets the Jira acceptance criteria, with tests and docs.
3. Commit with Conventional Commits, e.g. `feat(WP-42): add challenge API`.
4. Open an issue PR **targeting `develop`** with Jira link, commands, observed results, evidence and limitations.
5. Obtain one review from a different contributor; pass applicable CI and resolve conversations; merge to `develop`.
6. Promote `develop` → `qa` through a reviewed PR. Validate the exact candidate with functional, integration, security and platform evidence.
7. Promote `qa` → `main` through a release PR only after documented QA acceptance and explicit instructor approval of that candidate. Revalidate after any post-approval change.

**Prohibited:** direct pushes, force pushes or deletion of `develop`, `qa` and `main`; individual PRs to `qa` or `main`; squashing long-lived promotion PRs; merging without the required gate. `main` remains the default branch unless the repository administrator explicitly changes it.

**SDD / ODD (R23):** *Spec-Driven Development* means the specification and acceptance criteria define the change and its tests. *Organic Driven Development* means feedback from real runs, reviews and demonstrations drives iterative adjustment. Neither authorizes fabricated evidence; instructor acceptance is still pending.

## 3. Roles and review ownership

| Area | Expected review responsibility |
| --- | --- |
| Product Owner / UI/UX | User flows, access rights, Free vs Premium demo, scoring rules, UX acceptance |
| Architect | System boundaries, APIs, major technology changes, security design impacts |
| Backend | Java/Spring Boot, persistence, authentication enforcement and third-party APIs |
| Front-end | React microfrontends, shared UI, microphone and platform packaging |
| Scrum / QA | Jira traceability, release evidence, acceptance checks, CI status |

These are **review areas**, not new Jira assignments. Use verified GitHub usernames; do not invent reviewers.

## 4. Branch protection and merge controls

Repository rulesets verified on 02 December 2026 (re-check before claiming enforcement):

- `2 PR for main` targets the default branch: 2 approvals, no deletion, no force-push (verified 02 December 2026).
- `PR Aproval` targets all branches: 1 approval, no deletion, no force-push (verified 02 December 2026).
- `develop` and `qa` consequently require one approval; `main` requires two technical approvals.
- The rulesets do **not** currently require CI status checks, conversation resolution or signed commits. Administrators should add the required workflows as status-check rules; until then reviewers must verify CI manually.
- The instructor-specific production approval is a **release policy gate**, not encoded in the current rulesets. The administrator must either encode it or maintain a documented release hold.

Rules are active, but an absent check rule still permits a merge with failing CI if reviewers do not verify it. Do not bypass a missing gate; report it to the Scrum Master.

## 5. CI/CD and QA/PROD evidence

### Repository checks

`.github/workflows/repository-checks.yml` runs `scripts/check_repository.py` on pull requests and pushes to `develop`, `qa` and `main`. It validates documentation, folder baseline and Markdown encoding. It is **not** an application build or test suite.

### Application CI

`.github/workflows/ci.yml` runs independent, conditional jobs:

- **Web:** React/TypeScript install, lint, typecheck, tests and build — runs when `apps/web/package.json` exists.
- **Java:** Java 21/Maven `verify` — runs when `apps/api/pom.xml` or `apps/api/core/pom.xml` exists.
- **Desktop:** Tauri check and Windows executable build on `windows-latest` — runs when `apps/desktop/src-tauri/Cargo.toml` exists.
- **Compose smoke:** Docker Compose startup and `tests/smoke/smoke_gateway.py` on `ubuntu-latest` — runs when a Compose file is present.

Missing modules are reported in the job summary as **pending**, not as passing application tests. Windows-specific builds never run on Linux runners.

### QA and production

- `develop` is the daily integration candidate.
- `qa` requires functional, integration, security and platform evidence for the exact commit.
- `main` requires QA acceptance plus explicit instructor approval. Deployment credentials must be scoped by environment.
- Local load balancing or Compose is not production high-availability evidence.

Use [`QA_RUNBOOK.md`](QA_RUNBOOK.md) and [`QA_EVIDENCE_TEMPLATE.md`](QA_EVIDENCE_TEMPLATE.md).

## 6. Documentation and decision changes

- Update `docs/` in the same PR as the change.
- Keep Confluence authoritative; the versioned Master Specification is a synchronized snapshot.
- Architecture changes require an ADR with context, options, risks, status and approval.
- Do not erase historical requirements or imply that QA/PROD marks mean tests passed.

## 7. Security and secrets

- Commit **no** `.env` files, private keys, tokens, user audio, transcripts, private documents or production credentials.
- Use GitHub Actions Secrets/Environments after accounts exist; test-only Stripe credentials only.
- Enforce user/role ownership for records, vectors and documents.
- Public documentation and screenshots must not expose personal data or private Confluence content.

## 8. Pull request definition of done

A PR is ready to merge only when:

- [ ] Jira issue and acceptance criteria are linked.
- [ ] The correct target branch is used (`develop`, `qa` promotion or `main` release).
- [ ] Implementation aligns with the current Master Specification.
- [ ] Applicable checks were executed and reported; missing modules/tests are explicitly pending.
- [ ] Documentation, ADR and Confluence impacts are recorded.
- [ ] Security, access and secrets exposure were reviewed.
- [ ] A different contributor reviewed and all required approvals/checks passed.
- [ ] For `main`: QA acceptance and explicit instructor approval are linked.

A workflow definition or directory being present is **not evidence** that an application, test or deployment exists.

## 9. Repository setup and current state

The repository was bootstrapped on 26 November 2026. `develop`, `qa` and `main` exist; `main` and `qa` were initialized from `63f3659`, and `develop` contains the merged foundation and repository-fix PRs.

1. Clone the repository and fetch all branches.
2. Install Node.js 24/pnpm 12.25.1; use Java 21 for backend work.
3. Run `pnpm install` and `pnpm check`.
4. Use the Jira branch workflow above; never push directly to permanent branches.
5. Administrators must verify rulesets for `develop`, `qa` and `main` and keep `main` as default unless an explicit change is decided.

See [`REPOSITORY_BOOTSTRAP.md`](REPOSITORY_BOOTSTRAP.md) for initial setup history.

## Sprint 2 promotion gate

Require the CI `Integration readiness` result on promotion, successful repository checks, platform connectivity evidence and the approved AWS Academy EC2 QA endpoint. Missing P0 modules block acceptance. Use the digest manifest from the [QA image publication workflow](../../.github/workflows/publish-images.yml) and keep Docker Hub secrets inside the QA environment. See [WP-90 evidence](../sprint-2/integration-evidence.md) for the ruleset audit and owner follow-up.
