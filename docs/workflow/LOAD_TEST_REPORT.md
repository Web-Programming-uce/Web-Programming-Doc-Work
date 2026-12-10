# WP-111 local load test — 9 December 2026

Application baseline `2a116bb`. Windows, Java 21, two Spring core replicas, Spring gateway, Nginx 1.28.0, PostgreSQL 16.16 and Keycloak 26.8.2. Native Nginx used the versioned load-balancer configuration with loopback addresses in place of Compose DNS. The local identity provider imported the repository DEV realm. k6 authenticated the synthetic learner using the public skillcheck-web client and authorization code with PKCE.

| Scenario | Acceptance threshold | Observation | Result |
| --- | --- | --- | --- |
| [Catalog](evidence/2026-12-09/catalog-read.json) | HTTP failure rate <1%, p95 <500 ms, three valid ES challenges | 457 requests, zero failures, p95 4.56 ms | Passed |
| [Balance](evidence/2026-12-09/instance-balance.json) | 200 requests; each core receives at least 30% | 100 core-a, 100 core-b | Passed |
| [Search](evidence/2026-12-09/search.json) | HTTP failure rate <1%, p95 <800 ms, paged response | 199 requests including the probe, zero failures, p95 7.31 ms | Passed |
| [Attempts](evidence/2026-12-09/attempts-flow.json) | Create, upload and reach SCORED or REVIEW_REQUIRED; p95 <30 s | 3 complete iterations, 9/9 checks, completion p95 27.2 ms. All three attempts reached SCORED. | Passed |

Command for each scenario: `k6 run --quiet --summary-export <scenario>.json tests/load/<scenario>.js` with BASE_URL=http://127.0.0.1:18294. The identity port was 18180. The token exchange precedes the attempt timer. All four commands exited zero. These results supersede the 8 December search 404 on the older baseline. The workflow's container networking and cleanup still require a Linux Docker engine.
