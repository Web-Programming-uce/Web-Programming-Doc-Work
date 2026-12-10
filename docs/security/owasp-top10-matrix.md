# Sprint 3 security control matrix

The instructor's implementation assignment identifies these controls as SEG-01 through SEG-08. The sprint brief refers to the same eight positions as MON-01 through MON-08. Both identifiers appear below. Implementation evidence is scoped to the named behavior. Based on the [WP-31 security guide](../sprint-1/WP-31_Security_and_OWASP_Implementation_Guide.md) and the [official OWASP Top 10:2025](https://owasp.org/Top10/2025/).

| Instructor control / sprint ID | OWASP Top 10 risk (2025) | Planned implementation or existing class | Verifiable test or specification | State |
| --- | --- | --- | --- | --- |
| SEG-01 / MON-01 · Validate input on the server | A05 Injection | Challenge request constraints and AttemptService upload validation | ChallengeControllerTest.createRejectsInvalidDurationWithFieldErrors and AttemptServiceTest.rejectsAnUnsupportedSignature | VERIFICADO (named cases) |
| SEG-02 / MON-02 · Authenticate requests | A07 Authentication Failures | JwtDecoderConfig and the WP-104 local realm | JwtAudienceValidatorTest.rejectsTokenWithAnotherAudience; SecurityConfigTest.adminEndpointWithoutTokenReturns401Json; three k6 attempts authenticated through Keycloak PKCE | VERIFICADO (local realm and named cases) |
| SEG-03 / MON-03 · Enforce authorization | A01 Broken Access Control | WP-96 owner-scoped attempts and WP-94 role mapping | AttemptServiceTest.cannotReadSomeoneElsesAttempt and SecurityConfigTest.userRoleCannotCreateChallenges | VERIFICADO (ownership and role checks) |
| SEG-04 / MON-04 · Prevent injection | A05 Injection | ChallengeSpecifications builds Criteria API predicates and escapes LIKE wildcards | On a seeded catalog, an empty search returned five rows; literal percent and underscore each returned zero. | VERIFICADO (catalog search) |
| SEG-05 / MON-05 · Protect private data and secrets | A04 Cryptographic Failures | LocalAudioStorageAdapter and WP-98 webhook signature validation | LocalAudioStorageAdapterTest.storesAndDeletesInsideTheBaseDirectory and BillingWebhookControllerTest.invalidSignatureReturnsGeneric400 passed. Deployment storage permissions still need review. | IMPLEMENTADO (deployment evidence pending) |
| SEG-06 / MON-06 · Handle errors without internal details | A10 Mishandling of Exceptional Conditions | Core GlobalExceptionHandler | ChallengeControllerTest.databaseFailureReturnsControlledJsonErrorWithoutStackTrace | VERIFICADO (local Java tests) |
| SEG-07 / MON-07 · Secure browser/API interactions | A02 Security Misconfiguration | GatewayCorsConfiguration handles exact origins. WP-105 adds browser security headers. | GatewayRoutingTest.rejectsUnlistedOrigin and permitsConfiguredCapacitorPreflightWithoutCredentials. Cookie/CSRF decisions and headers require separate evidence. | VERIFICADO (exact CORS only) |
| SEG-08 / MON-08 · Review vulnerable dependencies | A03 Software Supply Chain Failures | WP-113 inventory scans and decision register | pnpm audit, OSV and Trivy SBOM scans completed for the integrated dependencies. HIGH gate blocked; review and image scans remain open. | VERIFICADO (inventory review) |

Related issues: [WP-94](https://uce-group-webprogramming.atlassian.net/browse/WP-94), [WP-96](https://uce-group-webprogramming.atlassian.net/browse/WP-96), [WP-98](https://uce-group-webprogramming.atlassian.net/browse/WP-98), [WP-104](https://uce-group-webprogramming.atlassian.net/browse/WP-104), [WP-105](https://uce-group-webprogramming.atlassian.net/browse/WP-105). Record the commit, test results and environment before changing a control to VERIFICADO.

## How to run the scans locally

Use Bash from the repository root with Docker, jq, Python 3, Java 21, Maven, Node 24 and the repository's pnpm version. SECURITY_FAIL_ON accepts HIGH (default, CVSS ≥7) or CRITICAL (≥9). Unscored OSV findings need manual review. Secret matches always fail. The SBOM job checks inventory completeness. pnpm audit supplies a separate report. Accepted risks are listed in `osv-exceptions.json` and `trivy-ignore.yaml`; each record carries an expiry date, after which the gate fails again.

### Git history

```bash
docker run --rm -e GIT_CONFIG_COUNT=1 -e GIT_CONFIG_KEY_0=safe.directory -e GIT_CONFIG_VALUE_0=/repo \
  -v "$PWD:/repo:ro" -w /repo zricethezav/gitleaks:v8.30.1 git --redact --no-banner .
```

### OSV dependency gate

```bash
mkdir -p security-results
mvn -B -f apps/api/pom.xml org.cyclonedx:cyclonedx-maven-plugin:2.9.1:makeAggregateBom -DoutputFormat=json
cp apps/api/target/bom.json security-results/maven.cdx.json
# Extract the application document for scanners that read only the first pnpm YAML document.
awk '/^---[[:space:]]*$/ { doc++; next } doc >= 2 {print}' pnpm-lock.yaml > security-results/pnpm-lock.yaml
if ! test -s security-results/pnpm-lock.yaml; then cp pnpm-lock.yaml security-results/pnpm-lock.yaml; fi
status=0
# The aggregate BOM is the resolved inventory: it applies the version overrides
# in apps/api/pom.xml. Scanning the raw POMs re-resolves the Spring Boot parent
# BOM and reports patch levels the build no longer produces.
docker run --rm -v "$PWD:/repo:ro" -w /repo ghcr.io/google/osv-scanner:v2.7.1 \
  scan source --format json -L security-results/pnpm-lock.yaml \
  -L security-results/maven.cdx.json > security-results/osv.json || status=$?
case "$status" in 0|1) ;; *) exit "$status";; esac
python3 docs/security/check-osv.py security-results/osv.json "$status"
```

### pnpm audit report

```bash
mkdir -p security-results
status=0
pnpm audit --audit-level=high --json > security-results/pnpm-audit.json || status=$?
jq -e 'type == "object" and (has("error") | not) and (has("metadata") or has("advisories"))' security-results/pnpm-audit.json >/dev/null
test "$status" -le 1
```

### Trivy container gate

```bash
export IMAGE=core  # Repeat for gateway and web
export RUNNER_TEMP="$(mktemp -d)"
case "${SECURITY_FAIL_ON:-HIGH}" in
  HIGH) levels=HIGH,CRITICAL ;;
  CRITICAL) levels=CRITICAL ;;
  *) echo "SECURITY_FAIL_ON must be HIGH or CRITICAL" >&2; exit 2 ;;
esac
case "$IMAGE" in
  core|gateway) docker build -f "apps/api/$IMAGE/Dockerfile" -t "skillcheck-$IMAGE:ci" apps/api ;;
  web) docker build -f apps/web/Dockerfile -t skillcheck-web:ci . ;;
  *) exit 2 ;;
esac
docker save "skillcheck-$IMAGE:ci" -o "$RUNNER_TEMP/$IMAGE.tar"
docker run --rm \
  -v "$RUNNER_TEMP/$IMAGE.tar:/image.tar:ro" \
  -v "$PWD/docs/security/trivy-ignore.yaml:/policy/trivy-ignore.yaml:ro" \
  aquasec/trivy:0.77.0 \
  image --input /image.tar --scanners vuln --severity "$levels" --exit-code 1 \
  --ignorefile /policy/trivy-ignore.yaml
```

### CycloneDX inventories

```bash
mkdir -p security-results
mvn -B -f apps/api/pom.xml org.cyclonedx:cyclonedx-maven-plugin:2.9.1:makeAggregateBom -DoutputFormat=json
cp apps/api/target/bom.json security-results/maven.cdx.json
docker run --rm -v "$PWD:/repo:ro" anchore/syft:v1.57.2 scan file:/repo/pnpm-lock.yaml \
  -o cyclonedx-json > security-results/pnpm.cdx.json
jq -e 'any(.components[]; .name == "react")' security-results/pnpm.cdx.json >/dev/null
jq -e 'any(.components[]; .name == "spring-core")' security-results/maven.cdx.json >/dev/null
```

Record findings in the [dependency review register](dependency-review.md).

Local evidence, 9 December 2026, application baseline `2a116bb`. Maven verify passed all 141 core and 16 gateway tests. These states describe local coverage. Browser security headers at the container ingress, final images, QA and production require environment-specific evidence.
