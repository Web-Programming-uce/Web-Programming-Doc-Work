# Test strategy and suites

The instructor requires load, unit, functional and E2E testing across frontend and backend in CI/CD with separate QA and PROD verification evidence (R08).

## Current status (02 December 2026)

- **Implemented:** `smoke/smoke_gateway.py`, a standard-library smoke check for the gateway catalog schema, instance endpoint and both `core-a`/`core-b` replicas.
- **Pending:** React/TypeScript unit and component tests, Java unit/integration tests, Playwright E2E, Android instrumentation, desktop UI tests and load/security suites. The applications themselves are not implemented yet.
- CI jobs are conditional on a module existing. A skipped job is **not** a successful application test; see the job summary and the QA evidence template.

## Gateway smoke

```bash
python3 tests/smoke/smoke_gateway.py --base-url http://127.0.0.1:8081 --attempts 10
```

The default mode requires both `core-a` and `core-b`. Use `--allow-single` only for a single-replica component check, never as load-balancer acceptance evidence.

## Future suites

- Backend: unit, repository, contract and integration tests with Maven.
- Frontend: component tests plus Playwright E2E for the 60–90 second challenge, Spanish Free and English Premium demo.
- Load: synthetic concurrent users against the gateway/load balancer; record latency and error rate.
- Security/privacy: authorization, ownership of documents/vectors, CORS, microphone consent and OWASP checks.

Report evidence in Jira with the exact commit and environment. Never mark a test type complete without running it.

## Sprint 3 browser tests

10 December 2026, pre-merge integration check against Jordan PR #36 at 0d0c866 (includes #42, #34 and #35). The frontend passed 245 unit tests. All 30 WP-110 browser cases passed in 16.7 seconds across desktop Chromium and emulated Pixel 7, including all 22 previously gated cases. The catalog used local Spring and PostgreSQL. The protected routes used Vite development mock login, intercepted API responses and synthetic microphone input. Real identity, audio processing and physical device permissions still require an integrated environment. These results apply to the PR head. Repeat after merge into develop.

On 10 December 2026, WP-110 integrated develop `1861d2f` and reconciled the pnpm lockfile. Frozen installation succeeded. All eight active browser cases passed in 10.9 seconds against the integrated React frontend and a local Spring catalog backed by PostgreSQL.

An isolated run against WP-100 `7e6a307` exercised desktop Chromium and Pixel 7 emulation with a synthetic microphone and a mocked challenge endpoint. Both original recording specs on both projects stopped at the login form because that route is still a placeholder. Two diagnostic cases per project entered the practice route directly. All four passed: consent gated access, simulated denial showed the permission error, recording advanced the timer, stopping produced an audio preview, and a short recording prompted for confirmation. Confirming showed the disconnected-upload message and sent zero attempt requests. Discarding removed the preview and returned to microphone setup. Keep all 22 pending cases excluded on develop until their screens and integrations land.

Verified locally on 9 December 2026 against develop `2a116bb`. With the reconciled lockfile, `pnpm install --frozen-lockfile` succeeded. The active suite passed 8/8 in 5.3 seconds against the React app and native Spring gateway. The other 22 project/case combinations await the frontend screens. The run used installed Chromium via E2E_CHROMIUM_PATH and generated `tests/playwright-report/index.html`.

With Node 24 and the repository pnpm version, run `pnpm install --frozen-lockfile`, `node scripts/demo.mjs start` and `pnpm --filter @skillcheck/tests exec playwright install chromium`. Run `pnpm --filter @skillcheck/tests e2e` and open the report with `pnpm --filter @skillcheck/tests e2e:report`. Stop the stack with `node scripts/demo.mjs stop`.

The catalog uses the running API. The retry case intercepts the catalog request. The suite checks desktop Chromium and Pixel 7 emulation, including serious/critical axe findings in both color schemes. E2E_BASE_URL overrides the default local web origin. E2E_INCLUDE_PENDING=1 enables the hash-route contracts for the upcoming recording, results, history, login and dashboard screens. They assume the development mock authentication mode. The microphone fixture contains a generated 75-second tone.

The separate workspace-wide `pnpm check` reached the desktop package and stopped because Cargo was unavailable on the local Windows host.
