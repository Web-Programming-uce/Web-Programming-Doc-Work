# Administrator verification

Record the reviewer, date, branch, applicable ruleset and evidence link for each item.

- [ ] In Settings → Rules → Rulesets inspect the effective rules for develop, qa and main. Confirm PRs, review counts, required checks and restrictions on force pushes and deletions against [the workflow](GIT_WORKFLOW.md).
- [ ] Verify issue PRs target develop, QA promotions originate on develop, and production releases originate on qa. Record instructor approval for release.
- [ ] In Settings → Environments → qa confirm the required reviewers and review a deployment that waited for approval.
- [ ] Check QA_INGRESS_URL and PROD_INGRESS_URL in the appropriate environment variables. Record the environment and a successful ingress check.
- [ ] Verify that each CODEOWNERS account, including @Jordanjisv for the front end, has write access. Confirm requested reviewers on a PR after the ownership rules reach its base branch.

Outstanding settings and review evidence belong in Jira.
