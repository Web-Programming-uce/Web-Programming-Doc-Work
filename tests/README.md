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
