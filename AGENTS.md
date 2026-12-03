# SkillCheck Agent Instructions

This file does not replace the product specification. **Read the entire** [`docs/requirements/SkillCheck_Master_Specification.md`](docs/requirements/SkillCheck_Master_Specification.md) **first**, then the current Jira issue.

## Mandatory project boundaries

- R01–R26 from the instructor are mandatory; OPT-01 is optional.
- Backend: Java 21 / Spring Boot. Frontend: React + TypeScript. Node.js is build tooling only and must not replace the Java backend.
- Business contract: students/job seekers, 60–90 second oral challenges, Spanish Free / English demo Premium, 30/40/30 scoring, web/mobile/desktop parity, private user-aware retrieval.
- Keep the four required datastore categories; do not invent deployed infrastructure or claim production availability.
- R23 uses the team-supplied expansions: **SDD = Spec-Driven Development**, **ODD = Organic Driven Development**. Document specification, tests and feedback-driven iteration; instructor acceptance is still pending.

## Mandatory Git workflow (02 December 2026)

```text
issue branch (feat|fix|docs|test|chore)/WP-XX-topic
        -> develop  (daily integration, peer review + CI)
        -> qa       (reviewed promotion PR, functional/integration evidence)
        -> main     (release PR after QA acceptance + explicit instructor approval)
```

- Fetch current `origin/develop` and create the issue branch from it.
- Individual PRs target `develop` only. Promotion PRs target `qa`, then `main`.
- Never push directly to `develop`, `qa` or `main`; never force-push or delete them.
- Never merge an issue branch directly to `qa` or `main`; never squash long-lived promotion PRs.
- `main` remains the default branch unless the repository administrator explicitly changes it.
- A green workflow is not QA acceptance. Report missing modules and unexecuted tests as pending.

## Contribution rules

- Read [`CONTRIBUTING.md`](CONTRIBUTING.md) and [`docs/workflow/GIT_WORKFLOW.md`](docs/workflow/GIT_WORKFLOW.md).
- Modify only your assigned scope. Do not edit modules owned by another contributor without coordination.
- Include Jira key, commands, actual results, evidence and known limitations in every PR.
- Run `pnpm check` and the applicable module checks. Use [`docs/workflow/QA_RUNBOOK.md`](docs/workflow/QA_RUNBOOK.md) for integration evidence.
- Never commit secrets, private user data, audio, transcripts, generated binaries, `target/` or `node_modules/`.
- Never fabricate build, test, load or deployment results. Label unimplemented or untested work as *planned* or *pending*.
- Technical code and documentation are written in English.

Official repository: https://github.com/Web-Programming-uce/Web-Programming-Doc-Work
Confluence Master: https://uce-group-webprogramming.atlassian.net/wiki/spaces/WPS/pages/295265
