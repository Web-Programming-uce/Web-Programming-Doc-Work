# ADR-0001 — Monorepo and collaboration baseline

- **Status:** ACCEPTED — mandatory team working agreement (02 December 2026)
- **Date:** 2026-11-26
- **Updated:** 2026-12-02
- **Decision owner:** Scrum Master, on behalf of the SkillCheck team
- **Supersedes:** GitHub Flow proposal (single protected `main`, short-lived branches)
- **Master:** https://uce-group-webprogramming.atlassian.net/wiki/spaces/WPS/pages/295265
- **Repository:** https://github.com/Web-Programming-uce/Web-Programming-Doc-Work

## Context

The teacher requires one monorepo, a Java Spring Boot backend, a React frontend, multi-platform clients, microfrontends and QA/PROD evidence. The team needs one traceable integration path for five contributors working in parallel, with a testable candidate before production.

The earlier ADR proposed GitHub Flow with a single long-lived `main`. On 02 December 2026 the Scrum Master established a three-branch workflow to separate daily integration, QA validation and instructor-approved production release.

## Decision

Use the GitHub organization repository as a monorepo with three permanent branches and short-lived Jira branches:

- `develop` — daily integration of reviewed issue PRs.
- `qa` — testing gate; accepts reviewed promotion PRs from `develop` only.
- `main` — production; accepts release PRs from `qa` only after QA acceptance and explicit instructor approval.

Individual branches use `feat/WP-XX-topic`, `fix/WP-XX-topic`, `docs/WP-XX-topic`, `test/WP-XX-topic` or `chore/WP-XX-topic` and target `develop`. Promotion PRs preserve branch ancestry and are not squashed. Direct pushes, force pushes and deletion are prohibited on the three permanent branches.

Repository layout:

- `apps/api` — Java 21 / Spring Boot Maven modules.
- `apps/web` — React/TypeScript shell and microfrontends.
- `apps/site` — Astro public site.
- `apps/mobile` — Capacitor packaging.
- `apps/desktop` — Tauri packaging.
- `packages/*` — shared UI and contracts.
- `infra` and `tests` — deployment and verification assets.

CI runs independent repository, frontend, backend, Tauri-on-Windows and Docker Compose smoke jobs on `develop`, `qa` and `main`. Missing modules are reported as pending rather than as successful tests. R23 is interpreted with the team-supplied expansions Spec-Driven Development and Organic Driven Development; instructor acceptance remains pending.

This decision does not approve cloud spend, production deployment, real payment processing or claims of high availability.

## Alternatives

- **Single `main` with GitHub Flow:** simpler, but no explicit QA candidate or instructor release gate.
- **Direct main commits:** fastest locally, but unacceptable review and release risk for five contributors.
- **Long-lived feature branches:** higher drift and integration risk; rejected in favour of short-lived Jira branches.

## Consequences

- Positive: clear DEV → QA → PROD promotion, reviewable evidence at each gate, one technical baseline and instructor control of production.
- Trade-offs: three branches and rulesets must be maintained; promotions add review overhead; CI must distinguish pending modules from passing implementations.
- `main` remains the default branch unless the repository administrator explicitly changes it.

## Acceptance / sign-off

- Scrum Master: ACCEPTED (02 December 2026)
- Product Owner: PENDING
- Architect: PENDING
- Backend lead: PENDING
- Frontend lead: PENDING
- Instructor: production release approval required per candidate
- R23 SDD/ODD expansions supplied by the team; instructor acceptance/evidence remains pending
