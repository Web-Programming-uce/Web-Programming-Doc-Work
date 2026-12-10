## Jira task

- Jira issue: [WP-XX](https://uce-group-webprogramming.atlassian.net/browse/WP-XX)
- Purpose / acceptance criteria:

## Target branch

- [ ] Issue PR targeting `develop` (individual contribution)
- [ ] Promotion PR `develop` → `qa` (integration evidence required)
- [ ] Release PR `qa` → `main` (QA acceptance + explicit instructor approval required)

## Changes made

-

## Verification

- [ ] Conventional Commits title passes the PR title check.
- [ ] Security impact reviewed and described below.
- [ ] OpenAPI/contract updated, or explain why the interface is unchanged.
- [ ] E2E evidence linked, or explain applicability.
- [ ] Load evidence linked, or explain applicability.

- [ ] Repository checks (`python3 scripts/check_repository.py` or `pnpm check`)
- [ ] Frontend build/typecheck/lint/tests (if applicable) — evidence:
- [ ] Java 21/Maven build/tests (if applicable) — evidence:
- [ ] Tauri Windows check/build (if applicable) — evidence:
- [ ] Docker Compose gateway/catalog/load-balancer smoke (if applicable) — evidence:
- [ ] Module does not exist yet / check not applicable — explain:

### Commands / observed evidence

```text
# commands and actual results, including failures and limitations
```

## Integration and QA evidence

- Web:
- Android:
- Desktop:
- Gateway:
- Load balancer:
- PostgreSQL:
- Evidence template followed (`docs/workflow/QA_EVIDENCE_TEMPLATE.md`): yes / no / not applicable

## Design and documentation

- [ ] The Master Specification was checked for conflicting requirements and R01–R26 remain intact.
- [ ] Relevant docs, API schema, ADR, README and/or Confluence snapshot were updated or marked not applicable.
- [ ] SDD/ODD impact documented (specification and feedback-driven iteration) or not applicable.
- Related Confluence / ADR pages:

## Security and deployment impact

- [ ] No tokens, private user data, generated binaries, `target/` or real Stripe credentials are included.
- [ ] Authorization, storage, AI retrieval, microphone and payment risks were considered as appropriate.
- QA/PROD impact (if any):

## Review and release gates

- Reviewer (someone other than the author):
- CI status (link):
- QA acceptance for `main` release (link/date):
- Explicit instructor approval for `main` (link/date):
- Open questions / team approvals needed:
