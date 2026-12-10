# ADR-0004 — Client architecture

- **Status:** PROPOSED — awaiting technical team ratification
- **Date:** 2026-12-09
- **Decision owner:** Technical team (Master approval register, Section 10.1)
- **Author:** Jostin Lemache (Architect, week 3)
- **Jira:** WP-108
- **Master:** https://uce-group-webprogramming.atlassian.net/wiki/spaces/WPS/pages/295265 · [repository copy](../requirements/SkillCheck_Master_Specification.md) (R02, R03, R04, R22, OPT-01, A-02 to A-05, Sections 4.2 and 5.2)
- **Detail:** [Rendering strategy](../architecture/rendering-strategy.md) (PROPUESTO), [C4 containers](../architecture/c4-containers.md)

## Context

SkillCheck must run on web, Android and Windows with the same primary features (R03, Master §3.3). The instructor requires React (R02), microfrontends (R04), Astro (R22) and academic evidence of SSR, SSG, ISR, CSR and Jamstack with Next.js (OPT-01). The native apps must record audio with the microphone (WP-107).

## Decision

1. **Product client:** one **Vite + React + TypeScript single-page app** (`apps/web`) using CSR, with MVVM for screens (view components + typed view models/hooks + service adapters).
2. **Native wrappers:** **Capacitor** for Android (`apps/mobile`) and **Tauri** for Windows (`apps/desktop`) load the static build of the same SPA.
3. **Public site:** **Astro** (`apps/site`) for landing and public documentation (SSG / Jamstack). It does not contain the authenticated product.
4. **Microfrontends:** challenges, progress and administration as React microfrontends composed by a shell, as planned in the Master (Module Federation proposal, A-03). Remote loading must be tested inside the packaged native apps before adoption.
5. **Rendering:** the product stays CSR; SSR and ISR are demonstrated in an independent Next.js module `apps/rendering-lab` (proposal; see [rendering-strategy.md](../architecture/rendering-strategy.md)).
6. **Shared UI:** `@skillcheck/ui` (`packages/ui`) is the product design system; Chakra UI and MUI stay in `apps/ui-labs`.

## Alternatives considered

- **Next.js for the whole product:** SSR/ISR would not run inside Capacitor or Tauri (no Node.js server there), and it would add a second server runtime next to Spring Boot.
- **Separate native apps (Kotlin, WinUI):** three codebases for a five-person team; breaks parity.
- **Astro for the authenticated app:** good for content, weak for a highly interactive recording flow.
- **No microfrontends:** simpler, but R04 is mandatory.

## Consequences

- **Positive:** one codebase for three platforms; static files are easy to package and to serve from Nginx; clear split between product (CSR), public content (SSG) and academic lab (SSR/ISR).
- **Negative:** no SEO for the SPA (acceptable: private screens); Module Federation inside WebViews is unproven; the Next.js lab is an extra module to maintain.

## Evidence on `develop`

- `apps/web/src/challenges/` — catalog only (`IMPLEMENTADO`); WP-99…WP-103 screens `PLANIFICADO`
- `apps/mobile/` (Capacitor, `RECORD_AUDIO`) and `apps/desktop/src-tauri/tauri.conf.json` (CSP with `media-src` and WebSocket) — WP-107, PR #30; manual evidence in [native-mic-test.md](../sprint-3/native-mic-test.md)
- `apps/site/README.md` — Astro planned, not scaffolded
- `packages/ui/`, `apps/ui-labs/` — WP-114…WP-116
- Microfrontends and `apps/rendering-lab`: not present

## Open questions

- Ratify Module Federation (A-03) and test remote loading in Capacitor and Tauri.
- Ratify `apps/rendering-lab` and assign an owner and Jira ticket.
- Astro site owner and schedule (to be confirmed).
