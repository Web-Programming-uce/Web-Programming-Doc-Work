# QA runbook — reproducible commands

**Status:** The Core and Gateway Compose stack is versioned. Shared-UI commands require the React package. Record observed results in the evidence template for the exact candidate.

**Candidate:** always test the exact commit/tag being promoted.

## 0. Prerequisites

- Git, Node.js 24.22.0, pnpm 12.25.1, Java 21, Maven 3.9+, Rust/Cargo MSVC, Docker Engine with Compose v2, Android Studio/SDK for the mobile client.
- Windows desktop validation requires Windows 11 x64, WebView2 and the MSVC build tools.
- Set the target gateway explicitly. Local Compose is development evidence; the integrated QA candidate must use the approved EC2 QA ingress.

```bash
# Local development / Compose
export GATEWAY_URL=http://127.0.0.1:8081

# QA demonstration candidate (replace with the approved ingress URL; never commit a fixed IP)
export GATEWAY_URL=https://<approved-qa-ingress>
```

- Fetch the candidate without changing it:

```bash
git fetch origin
git switch --detach <candidate-sha>
```

## 1. Repository and documentation baseline

```bash
pnpm install --frozen-lockfile
pnpm check
python3 scripts/check_repository.py
```

Expected: repository and workspace checks pass. Run `python3 -m unittest discover -s tests/smoke` for transport regressions.

## 2. Gateway, catalog and load balancer (local DEV/Compose)

Run the launcher from the repository root. It verifies the gateway contract and reports backend-only mode when shared web inputs are missing.

```bash
node scripts/demo.mjs start
node scripts/demo.mjs check
node scripts/demo.mjs status
node scripts/demo.mjs logs
node scripts/demo.mjs stop
```

For an explicit backend-only run, use `node scripts/demo.mjs backend`. The launcher waits for Compose health, checks exactly three challenge records, and sends ten requests to observe both `core-a` and `core-b`. When web is built and running, it verifies the same API through the web ingress. The stop command preserves PostgreSQL volumes.

### 2.1 QA candidate on EC2

For the integrated QA demonstration, run the same smoke against the approved ingress without starting local Compose:

```bash
export GATEWAY_URL=https://<approved-qa-ingress>
curl -fsS "$GATEWAY_URL/api/v1/challenges"
python3 tests/smoke/smoke_gateway.py --base-url "$GATEWAY_URL" --attempts 10 --expected-catalog-size 3
```

Record the EC2 environment, Docker Hub image tags/digests, `docker compose ps` from the instance and the external `curl` output. Local Nginx/Compose is not QA acceptance and a single EC2 instance is not production high availability. Production deployment from `main` remains pending instructor approval.

## 3. PostgreSQL

Use the service and credentials declared by the Compose file; do not guess production values:

```bash
docker compose -f infra/compose.yaml ps
docker compose -f infra/compose.yaml exec <postgres-service> \
  psql -U <db-user> -d <db-name> -c '\dt'
docker compose -f infra/compose.yaml exec <postgres-service> \
  psql -U <db-user> -d <db-name> -c 'select count(*) from <expected-table>;'
```

Record the service name, database, migration/table state and any failed query. Never paste credentials into evidence.

## 4. Web

```bash
pnpm install --frozen-lockfile
pnpm --dir apps/web run lint
pnpm --dir apps/web run typecheck
pnpm --dir apps/web run test
pnpm --dir apps/web run build
```

Record the browser, viewport, tested flows (login/registration, catalog, 60–90 second challenge, Spanish Free vs English Premium demo, score breakdown), console/network errors and screenshots. Native builds must use the approved QA URL, not a committed fixed IP or localhost.

## 5. Android

```bash
pnpm install --frozen-lockfile
VITE_API_BASE_URL="$GATEWAY_URL" pnpm --dir apps/web run build
pnpm --dir apps/mobile exec cap sync android
cd apps/mobile/android && ./gradlew assembleDebug
adb install -r app/build/outputs/apk/debug/app-debug.apk
adb shell am start -n edu.uce.skillcheck.mobile/.MainActivity
```

Record device/emulator model, Android version, APK path, tested flows, microphone permission behavior, and logcat errors. Use application ID `edu.uce.skillcheck.mobile`.

## 6. Desktop (Windows)

```bash
pnpm install --frozen-lockfile
pnpm --dir apps/desktop check
pnpm --dir apps/desktop build
apps/desktop/src-tauri/target/release/skillcheck-desktop.exe
```

For development mode locally:

```powershell
$env:VITE_API_BASE_URL = "http://127.0.0.1:8081"
pnpm --dir apps/desktop dev
```

For the QA candidate, build the Windows executable with the approved ingress origin:

```powershell
$env:SKILLCHECK_ENV = "QA"
$env:VITE_API_BASE_URL = "https://<approved-qa-ingress>"
pnpm --dir apps/desktop build
```

The URL only takes effect once the shared React build is integrated; the current placeholder shell does not call the gateway. Record window title/size, whether the shared React UI loaded, API requests observed, installer path, installation/uninstallation result and any signing limitation. The current desktop shell uses a labeled placeholder until `apps/web/dist` is integrated.

## 7. CI evidence

For each job, record the workflow run URL, commit SHA and conclusion:

- `Repository checks`
- `React / TypeScript`
- `Java 21 / Maven`
- `Tauri Windows build`
- `Docker Compose integration smoke`

A skipped or pending job is not a successful test. Paste the job summary that lists pending modules.

## 8. Load-balancer distribution

Run at least 10 sequential requests and count the IDs:

```bash
for i in $(seq 1 10); do
  curl -fsS "$GATEWAY_URL/api/v1/instance"
  echo
done
```

Acceptance requires both `core-a` and `core-b`. Local Nginx round-robin is integration evidence only; it does not prove AWS ALB or production high availability. For QA, use the approved EC2 ingress URL.

## 9. Failure handling

Do not repair the machine or infrastructure during a QA run unless that is the assigned task. Capture the failure, the exact command, the exit code, relevant logs and the environment; report the candidate as rejected or blocked instead of editing the result.

## Candidate publication and deployment

Use the [Sprint 2 integration evidence](../sprint-2/integration-evidence.md) for Docker Hub, digest manifest and EC2 deployment steps. Require three catalog records, both real replicas, PostgreSQL persistence through container replacement, and same-origin Web, Android and desktop connectivity evidence for the approved candidate.
