# WP-90 Sprint 2 integration evidence

Candidate baseline: develop at `75732ece0d9ccdd2035d5d6d4de7ebbbfcfc6103`.
The GitHub PR and run artifacts identify the exact integration candidate.

Local results: frozen pnpm installation passed. Maven verified the parent and core with Java 21 and 12 passing tests. Windows Cargo check and placeholder executable build passed. The executable launched with the SkillCheck window title. Repository checks, workflow lint and catalog validation passed. The application stack remains unverified.

| Scope | Baseline availability and evidence |
| --- | --- |
| Core and PostgreSQL migrations | Core, Flyway schema and three Spanish seed rows are versioned. A Maven test pass alone does not verify a running database. |
| Web / Android | SKIPPED. WP-93 React and WP-89 Capacitor were absent from the audited tree. |
| Desktop | Tauri 2 is present. The DEV placeholder cannot prove shared UI or API connectivity. QA and PROD packaging require the shared React build. |
| Gateway / Nginx / Compose | SKIPPED. WP-91 modules and deployment Compose were absent. No live replicas, PostgreSQL persistence or web proxy results can be claimed. |
| Docker Hub / EC2 | SKIPPED. No approved namespace credentials, EC2 account access, reviewed QA commit or ingress were available to this run. |

## Integration interfaces

- Web uses relative `/api/v1` requests through its same-origin reverse proxy. Android and desktop consume `VITE_API_BASE_URL` when building the same `apps/web/dist` bundle. Capacitor must point its `webDir` to that output.
- Tauri uses `SKILLCHECK_ENV=DEV|QA|PROD` and restricts CSP connections to the configured API origin. Only DEV loopback HTTP is accepted by the wrapper. The installed Android or Windows app must be tested against approved QA ingress.
- CI expects the gateway in the `apps/api/pom.xml` reactor, a Compose file in `infra/` or root, and web and gateway Dockerfiles at `apps/web/Dockerfile` (root context) and `apps/api/gateway/Dockerfile` (`apps/api` context). Existing core Dockerfile expects `apps/api` context. WP-91 and WP-92 must account for both child POMs in Docker build layers when the gateway joins the reactor.
- Compose CI defaults to loopback ports 8080 (web ingress) and 8081 (gateway), and PostgreSQL service `postgres`. Set `CI_WEB_URL`, `CI_GATEWAY_URL` or `CI_POSTGRES_SERVICE` in repository variables if the integrated stack uses different settings. The database smoke uses official PostgreSQL container environment names, an isolated CI database and a disposable persistence marker.
- Required catalog fields are `id`, `title`, `description`, `language: ES` and integer `durationSeconds` in 60–90. Ten instance requests must observe both `core-a` and `core-b`.

## Publication and QA deployment

1. Set repository variables `QA_INGRESS_URL` and `PROD_INGRESS_URL` to the approved HTTPS origins before native packaging for those environments. Review the issue PR into `develop` and promote the complete candidate through a reviewed PR into `qa`. Require successful CI, repository checks and the real Compose smoke for that exact QA SHA.
2. Configure the GitHub `qa` environment with a deployment restriction to `qa`, required independent reviewers, the approved `DOCKERHUB_NAMESPACE`, `QA_EC2_PLATFORM` (`linux/amd64` or `linux/arm64`), and `DOCKERHUB_USERNAME` and `DOCKERHUB_TOKEN` secrets. Enable immutable `sha-<commit>` tags for each Docker Hub repository. Keep credentials scoped to this environment.
3. The reviewed QA merge starts **Publish QA images** on `qa`. Approve the QA environment job after the exact-SHA CI checks and retain `qa-deployment-manifest`. The workflow checks the reviewed promotion and exact-SHA integration evidence before accessing credentials. Its manifest records three digest references. Use the same core digest for both replicas.
4. WP-91 deploys the exact manifest with the registry-image Compose configuration on authorized AWS Academy EC2. Only the approved HTTPS ingress is public. Isolate DEV, QA and PROD project names, networks, volumes, databases and secrets. Keep PostgreSQL and replica listeners private. Preserve volumes when restarting or stopping the QA stack.
5. Run the gateway smoke from outside EC2, verify web and native clients and attach the command results to QA evidence. One instance with two containers demonstrates round-robin and replica recovery. Production promotion requires documented QA acceptance and explicit instructor approval.

## Owner follow-up

- WP-89 Jordan: integrate Capacitor Android, lockfile, shared `webDir`, and device connectivity evidence.
- WP-91 Dennis: integrate Gateway, Nginx, Compose, registry deployment configuration and approved EC2 ingress and parameters. Verify real replicas, persistent storage and the exposed ports.
- WP-92 Jostin: review the Maven reactor and adjust Maven Docker POM layers only if the gateway introduces a build failure.
- WP-93 José: integrate the React package, web Dockerfile, proxy, build and test scripts.
- WP-90 Darwin: verify final CI and portable package artifacts after the above are merged.
- Repository administrator: scope `PR Aproval` (28190093) to permanent branches, keep `2 PR for main` (28190314), and require **Repository checks**, applicable CI and **Integration readiness** on promotion branches. Enforce review thread resolution and maintain the instructor release hold. Configure the approved QA environment and registry.
