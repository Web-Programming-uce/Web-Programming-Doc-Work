# Gateway load tests

Start the demo with `node scripts/demo.mjs start`. From the repo root create `tests/load/results/`, then run:

```bash
k6 run --summary-export tests/load/results/catalog-read.json tests/load/catalog-read.js
k6 run --summary-export tests/load/results/instance-balance.json tests/load/instance-balance.js
k6 run --summary-export tests/load/results/search.json tests/load/search.js
k6 run --summary-export tests/load/results/attempts-flow.json tests/load/attempts-flow.js
```

BASE_URL defaults to http://127.0.0.1:8081 (origin only). Search reports SKIPPED for a missing route. Balance samples 200 responses and expects at least 30% from each replica.

For attempts, enable the [DEV identity overlay](../../infra/keycloak/README.md) for both core replicas and start Keycloak. Export LOAD_USER and LOAD_PASSWORD from the disposable realm, or set TOKEN to a current synthetic USER access token. KEYCLOAK_PORT defaults to 8180. The code obtains a fresh token via authorization code with PKCE before measuring the attempt. ATTEMPT_P95_MS defaults to 30000. The manual workflow configures the overlay, imports the repository's synthetic learner, waits for readiness, runs k6 and removes the runner's containers and volumes. Keep tokens out of logs and artifacts.

[Latest local load measurements](../../docs/workflow/LOAD_TEST_REPORT.md)
