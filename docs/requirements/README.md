# Requirements and traceability

| Document | Purpose | Ownership and review |
|---|---|---|
| [Master Product & Technical Specification](SkillCheck_Master_Specification.md) | Versioned snapshot of product scope, R01–R26, the historical OPT-01 entry, the required academic rendering evidence and the Sprint 3 contract register. | Product Owner owns product rules. Architecture and Security review the decisions in their areas. |
| [University compliance matrix](university-compliance-matrix.md) | Maps 44 academic requirements to repository paths, Jira work, evidence and current status. | Product Owner maintains requirement traceability. QA verifies claims with the responsible implementers. |
| [Confluence change package](CHANGES_FOR_CONFLUENCE.md) | Exact proposed replacements against the audited develop baseline, evidence anchors and unresolved decisions. | OpenCode coordinates synchronization after checking the authoritative page and recording required approvals. |
| [Sprint 3 acceptance criteria](../product/acceptance-criteria-sprint-3.md) and [UX specifications](../product/ux-specs-sprint-3.md) | Product scenarios and interaction requirements. Their implementation labels reflect the WP-117 baseline. | Product Owner and UI/UX review. Use Master §13 for the newer source audit and current gaps. |
| [OpenAPI](../api/openapi.json) | Versioned API contract. IDs, creation fields, duplicate responses and results still require the reconciliation tracked in Master §13. | API owners reconcile contract and implementation with consumer owners. |

The `v1.0-RC1_snapshot` PDF is a historical presentation artifact. Use the Markdown for this repository revision and check the current authoritative Confluence version before synchronization. ADR-0001 establishes the `develop` → `qa` → `main` promotion path. [Confluence Master](https://uce-group-webprogramming.atlassian.net/wiki/spaces/WPS/pages/295265) · [ADR-0001](../decisions/ADR-0001-proposed-architecture-and-workflow.md)

Keep RF and FR identifiers distinct. When evidence changes, record the Jira issue, baseline or test revision, environment, outcome and affected matrix rows. Required changes to instructor scope, product rules and architecture need the appropriate documented decision. Update the repository snapshot and authoritative page together through the approved workflow. Preserve historic artifacts and identify their superseding sections. [Git workflow](../workflow/GIT_WORKFLOW.md)
