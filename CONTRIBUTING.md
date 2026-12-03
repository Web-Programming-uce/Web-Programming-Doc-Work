# Contributing to SkillCheck

Thanks for helping implement SkillCheck as **one coordinated software project**.

## Before you start

1. Read the [Master Specification](docs/requirements/SkillCheck_Master_Specification.md) and the relevant Jira issue. Respect R01–R26 and the agreed business contract.
2. Confirm the module you own and avoid editing another contributor's application without coordination.
3. Use the team-supplied R23 definitions: **Spec-Driven Development** (specification and acceptance criteria drive the change) and **Organic Driven Development** (real feedback and defects drive iteration). No result may be invented.

## Branch and PR workflow

```text
origin/develop -> feat|fix|docs|test|chore/WP-XX-topic -> PR to develop
develop -> PR to qa (reviewed promotion, integration evidence)
qa -> PR to main (release only after QA acceptance + explicit instructor approval)
```

1. Fetch `origin/develop` and create `feat/WP-XX-name`, `fix/WP-XX-name`, `docs/WP-XX-name`, `test/WP-XX-name` or `chore/WP-XX-name`.
2. Make an atomic change. Use Conventional Commits (`feat(WP-XX): ...`, `fix(WP-XX): ...`, `docs(WP-XX): ...`).
3. Run applicable checks: `pnpm check`, module build/tests and `python3 scripts/check_repository.py`.
4. Open a PR **targeting `develop`** with the provided template. Include Jira/Confluence links, commands, observed results, evidence and limitations.
5. Obtain a review from another contributor, pass applicable CI, resolve conversations and merge. Update Jira with the merged PR.
6. Promote `develop` to `qa` only through a reviewed PR with functional/integration evidence. Promote `qa` to `main` only after documented QA acceptance and explicit instructor approval of that candidate.

**Never** push directly to `develop`, `qa` or `main`, force-push, delete permanent branches, or merge an issue branch directly to `qa`/`main`. Do not squash long-lived promotion PRs.

## Quality and documentation

- Add or update tests with the change; report tests that do not exist as pending.
- Update relevant README, ADR, API contract and versioned Master Specification content when behavior or decisions change.
- Integration evidence follows [`docs/workflow/QA_RUNBOOK.md`](docs/workflow/QA_RUNBOOK.md) and the [evidence template](docs/workflow/QA_EVIDENCE_TEMPLATE.md).
- CI jobs are conditional on a module existing. A skipped job is **not** a passing application test.
- Changes to architecture, scoring, security requirements or instructor-defined requirements need an approved ADR and coordinated Confluence update.

## Security

Do not disclose API keys, tokens, user audio/transcripts, private documents or real Stripe credentials in commits, PRs or public comments. Never claim unrun tests or unavailable deployments as successful.

See the [complete Git workflow](docs/workflow/GIT_WORKFLOW.md), [repository bootstrap](docs/workflow/REPOSITORY_BOOTSTRAP.md) and [QA runbook](docs/workflow/QA_RUNBOOK.md).
