# Definition of Done for an issue PR

- [ ] The author links the Jira acceptance criteria and identifies the affected contract and modules.
- [ ] New or changed behavior has a test. Record the command, commit and actual result for each applicable test.
- [ ] Run `pnpm check` for the workspace or `mvn -f apps/api/pom.xml verify` with Java 21 for the API. Attach the green output for every affected area.
- [ ] For API changes update OpenAPI and verify the documented request, response and error cases.
- [ ] Review the diff and logs for secrets and private data. Use synthetic fixtures.
- [ ] Update the module README with changed setup, variables and verification steps.
- [ ] Attach E2E and load evidence when applicable. Explain any skipped check and leave unverified criteria open.
- [ ] Paste the commands, results and artifact links in the PR to develop. Link that PR in Jira.
- [ ] Obtain independent review, resolve feedback, pass required CI and confirm the merge before marking the issue Done.

Promotion to QA and production follows the [Git workflow](GIT_WORKFLOW.md).
