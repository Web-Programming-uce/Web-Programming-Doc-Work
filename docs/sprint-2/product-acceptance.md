# Sprint 2 product acceptance

**Status:** Pending execution on the integrated QA candidate and validation by the Product Owner and independent reviewer.

Record the SHA, approved HTTPS ingress, devices, CI run and artifact links for each result. WP-89 remains assigned to Jordan Sanchez Velarde. Darwin Toapanta implemented the emergency Android recovery. No acceptance decision is recorded here.

| Platform or area | Evidence required | Status at recovery |
| --- | --- | --- |
| Web | Build React, open the approved ingress, load the Spanish challenge catalog through same-origin `/api/v1/challenges`, and verify error behavior. | Shared React catalog integrated on develop. Evidence from the approved ingress and product acceptance are pending. |
| Android | Sync the shared output, assemble APK, record CI artifact and device/OS, launch, and load the real catalog against QA HTTPS. Verify the normal build rejects cleartext. | Native project generated. Shared bundle, APK and device evidence pending. |
| Windows desktop | Build and launch Tauri with the shared React bundle. Record executable artifact, Windows/WebView2 versions and a real catalog request to QA HTTPS. | DEV placeholder CI passed in WP-90. Shared UI and connectivity pending. |
| Gateway and replicas | Verify the approved ingress returns exactly three schema-valid Spanish challenges, and observe `core-a` and `core-b` over at least ten requests. | Pending QA deployment and external verification. |
| PostgreSQL | Record successful Flyway migrations and persistence after isolated database container replacement. | Pending integrated QA evidence. |

Run from outside the EC2 instance once an approved endpoint is available:

```sh
python3 tests/smoke/smoke_gateway.py --base-url "$QA_INGRESS_URL" --attempts 10 --expected-catalog-size 3
```

Record exact Docker Hub digests, EC2 platform and review links. One host with two replicas demonstrates load distribution and recovery. Do not promote to production until QA acceptance is documented and the instructor approves the release.
