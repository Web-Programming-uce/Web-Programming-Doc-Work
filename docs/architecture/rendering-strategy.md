# Rendering strategy

- **Document status:** `PROPUESTO` — proposal for team ratification; not an accepted decision.
- **Jira:** WP-108 · **Author:** Jostin Lemache (Architect, week 3)
- **Related decision:** [ADR-0004 Client architecture](../decisions/ADR-0004-client-architecture.md) (PROPOSED)
- **Master:** [Section 1.2 OPT-01 and Section 5.2](../requirements/SkillCheck_Master_Specification.md)
- **Academic traceability:** [University compliance matrix](../requirements/university-compliance-matrix.md) (rows U2-SSR, U2-ISR and related Unit 2 rows; WP-118)

State labels: `IMPLEMENTADO` = present on `develop` (path given) · `PLANIFICADO` = in the Master or a Jira task, not in the code yet · `PROPUESTO` = proposal that still needs team ratification.

## 1. Techniques and where they apply

| Technique | Where it runs | When the HTML is generated | How it is refreshed | Use in SkillCheck | State |
| --- | --- | --- | --- | --- | --- |
| **CSR** (client-side rendering) | Browser or native WebView | Minimal HTML shell at build time; the UI is built in the browser by JavaScript | New data through API calls; new UI after redeploy | Authenticated product: Vite React SPA in `apps/web`, also loaded by Capacitor and Tauri | `IMPLEMENTADO` for the challenge catalog only (`apps/web/src/challenges/`). Other product screens `PLANIFICADO` (WP-99…WP-103) |
| **SSG** (static site generation) | Build machine; files served by any static host or CDN | Once, at build time | Rebuild and redeploy | Public landing and documentation with Astro in `apps/site` | `PLANIFICADO` (only `apps/site/README.md` exists) |
| **Jamstack** | Static files on CDN + separate APIs | At build time | Rebuild for content; APIs give live data | Astro site as static front end, Core REST API as a separate service | `PLANIFICADO` |
| **SSR** (server-side rendering) | Node.js server for each request | On every request | Always fresh | Academic demonstration in an independent Next.js module `apps/rendering-lab` | `PROPUESTO` (folder does not exist) |
| **ISR** (incremental static regeneration) | Next.js server and cache | At build time, then again after a revalidation time or event | Background regeneration without full rebuild | Same independent Next.js module `apps/rendering-lab` | `PROPUESTO` (folder does not exist) |

The Next.js lab also needs its own CSR, SSG and Jamstack examples, because Master §5.2 states that product-side Vite CSR does not satisfy the Next.js demonstration by itself. The verification method for each mode is defined in Master §5.2.

## 2. Why the authenticated product stays CSR

The Android app (Capacitor) and the Windows app (Tauri) package the **static build output** of the web app (`index.html`, JavaScript and CSS) inside the native shell and load it from a local origin such as `http://tauri.localhost` or the Capacitor WebView. There is no Node.js server inside these apps, so SSR or ISR cannot run there. A CSR single-page app gives one codebase for web, Android and Windows (Master §3.3 platform parity) and keeps the Java Spring Boot Core as the only backend (R02). The private, user-specific screens also gain nothing from search-engine indexing. For these reasons SSR and ISR are kept in an isolated lab, and SSG is used only for public content.

## 3. Proposed layout

```mermaid
flowchart LR
    subgraph P["Product"]
        WEB["apps/web<br/>Vite React CSR<br/>IMPLEMENTADO (catalog)"]
        MOB["apps/mobile<br/>Capacitor<br/>loads static build"]
        DESK["apps/desktop<br/>Tauri<br/>loads static build"]
        SITE["apps/site<br/>Astro SSG / Jamstack<br/>PLANIFICADO"]
    end
    subgraph L["Academic lab"]
        LAB["apps/rendering-lab<br/>Next.js SSR, SSG, ISR, CSR, Jamstack<br/>PROPUESTO"]
    end
    API["Core REST API<br/>IMPLEMENTADO"]
    WEB --> API
    MOB --> WEB
    DESK --> WEB
    SITE -.-> API
    LAB -.->|"demo data only"| API
```

## 4. Open questions

- Team ratification of `apps/rendering-lab` as an independent Next.js module (owner and Jira ticket to be confirmed).
- Whether the lab reads demo data from Core or from its own mock API (to be confirmed; the lab must not become a second product backend).
- Which Next.js router (App Router or Pages Router) each demonstration uses (Master §5.2 asks to document it).
