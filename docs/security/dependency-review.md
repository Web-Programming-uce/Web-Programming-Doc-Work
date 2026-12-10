# Dependency review register

Attach the OSV and pnpm JSON reports, Trivy job and CycloneDX artifact to the issue. For an accepted risk, record rationale, accountable owner, approval, expiry and the follow-up issue. Accepted risks are enforced in machine-readable form (`docs/security/osv-exceptions.json` and `docs/security/trivy-ignore.yaml`); every entry expires, so the gate re-opens automatically on the expiry date.

| Date | Package and version | CVE or advisory | Decision and rationale | Owner | Evidence / expiry |
| --- | --- | --- | --- | --- | --- |
| 2026-12-10 | spring-webmvc 6.2.19 | CVE-2026-47890 | Accepted until the Spring Boot 4 migration. No fix on the 6.2 line managed by Boot 3.5 (patched in 7.0.9); the core API renders JSON only and uses no SSE fragment streaming. | Jose Cuadro | Found in run 48531884739; gate green in 48602840505; expires 2027-03-31 |
| 2026-12-10 | spring-webmvc 6.2.19 | CVE-2026-47884 | Accepted until the Spring Boot 4 migration. No fix on the 6.2 line; the application defines no `XsltView` resolvers. | Jose Cuadro | Found in run 48531884739; gate green in 48602840505; expires 2027-03-31 |
| 2026-12-10 | spring-webflux 6.2.19 | CVE-2026-47890 | Accepted until the Spring Boot 4 migration. No fix on the 6.2 line; the gateway proxies REST routes and does not render SSE fragments. | Jose Cuadro | Found in run 48531884739; gate green in 48602840505; expires 2027-03-31 |
| 2026-12-10 | spring-webflux 6.2.19 | CVE-2026-47892 | Accepted until the Spring Boot 4 migration. No fix on the 6.2 line; the gateway does not expose the affected header handling path. | Jose Cuadro | Found in run 48531884739; gate green in 48602840505; expires 2027-03-31 |

## Local review on 8 December 2026

Application baseline b9e4fd0. pnpm audit reported one critical, 23 high and one moderate advisory. OSV blocked the HIGH gate. The resolved Maven inventory and pnpm lockfile both contributed findings. Gitleaks detected no secrets across the 19 baseline commits. Both CycloneDX inventories were generated. Image scans and hosted CI evidence remain pending.

| Date | Package and version | Advisory | Decision | Triage owner |
| --- | --- | --- | --- | --- |
| 2026-12-08 | cross-spawn 7.0.6 (development dependency) | GHSA-ghv9-86vm-4v8m, reported CVSS 9.2 | Open. Review dependency paths and remediation with the module owner. | Scrum Master coordinates triage |

No risk acceptance recorded.

### Module handoff

Local Trivy 0.77.0 scans of the CycloneDX inventories reported the following HIGH and CRITICAL findings. Counts are scanner records per inventory and can overlap across tools.

| Inventory | High | Critical | Follow-up |
| --- | ---: | ---: | --- |
| pnpm | 23 | 1 | Jordan: review the web lint toolchain (`eslint → cross-spawn@7.0.6`, two high and one critical). Jostin: review the mobile development CLI (`@capacitor/cli → tar@7.5.24`, 21 high). Test the owning module after updating its dependencies or lockfile. |
| Maven reactor | 13 | 11 | José (core) and Jostin (gateway): review the resolved dependency trees together, including shared Spring dependencies, before changing the parent BOM. Rerun Maven verify and regenerate the inventory. |

Denis: rerun OSV, pnpm audit and the inventory scans against the updated commit. Preserve the full reports and rerun the three final-image scans when a Linux container engine is available. The Windows host reported firmware virtualization disabled. The inventory scans do not cover OS packages or image layers.

Local reproduction after generating the inventories:

```sh
trivy sbom --scanners vuln --severity HIGH,CRITICAL --format json --output trivy-pnpm.json pnpm.cdx.json
trivy sbom --scanners vuln --severity HIGH,CRITICAL --format json --output trivy-maven.json maven.cdx.json
```

### Integrated baseline, 9 December 2026

Rechecked develop `2a116bb` with the WP-113 workflow policy. pnpm audit returned 1 moderate, 23 high and 1 critical. OSV scanned the application lockfile, Maven manifests and resolved Maven inventory; the HIGH threshold exited 1. Trivy with the locally cached advisory database reported 23 high and 1 critical on the pnpm SBOM, and 13 high and 11 critical on the Maven SBOM. These inventory records may overlap. Existing web, mobile, core and gateway triage assignments remain open. No risk was accepted. Gitleaks reported zero matches in the 51 commits it scanned on the integration checkout. Final-image Trivy scans and a hosted CI run remain pending.

### Remediation, 10 December 2026

The first hosted run ([48531884739](https://github.com/Web-Programming-uce/Web-Programming-Doc-Work/actions/runs/48531884739)) executed all six jobs and failed `dependencies` and the three `containers` jobs. Every finding came from the integrated baseline, not from this workflow: Spring Boot 3.5.16 managed tomcat 10.1.55, netty 4.1.135.Final, jackson 2.21.4, postgresql 42.7.11 and (through `spring-cloud-starter`) bouncycastle 1.80.2; eslint resolved cross-spawn 7.0.6 and `@capacitor/cli` resolved tar 7.5.24; the runtime base images shipped Alpine packages below the security repository.

| Area | Change |
| --- | --- |
| Maven parent (`apps/api/pom.xml`) | tomcat 10.1.63, netty 4.1.139.Final, jackson 2.21.9, postgresql 42.7.15, bcprov-jdk18on 1.87 |
| pnpm (`pnpm-workspace.yaml`) | overrides `cross-spawn ^7.1.2`, `tar ^8.1.7` and `zod ^4.6.6` (the last one arrived with the web dependencies merged from develop), lockfile regenerated |
| Images | `nginx:1.28-alpine` → `nginx:1.30-alpine` (the 1.28 tag no longer receives Alpine fixes: nginx 1.28.3-r1 remained with 5 CRITICAL and 9 HIGH advisories fixed only from -r8) and `apk upgrade --no-cache` in the three runtime stages |
| OSV job | scans the resolved CycloneDX BOM and the lockfile instead of re-resolving the POMs, which reported patch levels the build no longer produces |
| Gate | `docs/security/osv-exceptions.json` and `docs/security/trivy-ignore.yaml` enforce the accepted risks above and fail once an entry expires |

Verification on the branch: `mvnw -DskipTests package` succeeds for both modules and the packaged jars carry tomcat 10.1.63, netty 4.1.139.Final, jackson 2.21.9, postgresql 42.7.15 and bcprov 1.87. `pnpm install --frozen-lockfile`, `pnpm audit --audit-level=high` (0 advisories) and the Capacitor CLI (8.6.3 with tar 8.1.7) run locally. Image scans and the final workflow result are verified in CI only, because this host has no container engine.
