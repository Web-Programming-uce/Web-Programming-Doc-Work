# Architecture documents

The C4 views, integration paths, and diagrams are currently versioned under `../sprint-1/` as WP-20. New approved system-level diagrams may be organized here through a PR, with a link back to the Master Specification and an ADR when architecture decisions change.

## Sprint 3 architecture documents (WP-108)

- [Backend hexagonal architecture](backend-hexagonal.md) — real Core package tree, dependency-rule check, ports and adapters, and test layers.
- [C4 context and container views](c4-containers.md) — Mermaid C4 diagrams with every container labelled IMPLEMENTADO, PLANIFICADO or PROPUESTO.
- [Audio attempt flow](audio-flow.md) — sequence from recording to score, request path through both Nginx layers, failure paths and the two-replica WebSocket limitation.
- [Rendering strategy](rendering-strategy.md) — SSR, SSG, ISR, CSR and Jamstack mapped to SkillCheck (PROPUESTO).

Related decisions: [ADR-0003 to ADR-0007](../decisions/README.md) (PROPOSED).
