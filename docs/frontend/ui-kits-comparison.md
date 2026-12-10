# UI kits comparison

## Objective

Compare SkillCheck UI, Chakra UI and Material UI on the same academic exercise. Evaluate the integration work, theme interoperability, accessibility and delivered bundle sizes in one executable lab.

## Experimental methodology

One React application uses a shared shell, synthetic Spanish copy, reference layout and form state machine. The hash router loads each implementation through a separate Vite dynamic import. The project versions, stylesheet, local Poppins assets and browser viewport are held constant. The component gallery is an additional feature on the SkillCheck route, so the route measurements describe the user-visible lab and include that gallery.

The production build is measured by traversing the Vite manifest from the HTML entry and selected route. Browser validation separately tests theme changes, layout and interactions against the production output.

## Environment and versions

| Tool or library | Version |
| --- | --- |
| Node.js | 24.22.0 |
| Pinned pnpm | 12.25.1 |
| React and React DOM | 19.3.1 |
| TypeScript | 5.9.3 |
| Vite | 8.3.7 |
| React Router | 7.18.7 |
| SkillCheck UI workspace package | 0.1.0, WP-114 and WP-115 merged at `91cbbb3` |
| Chakra UI | 3.38.0 |
| Material UI | 9.6.0 |
| Emotion React / Styled | 11.14.0 / 11.14.1 |
| Vitest | 5.1.2 |
| Playwright Core / axe-core | 1.60.0 / 4.14.1 |
| Browser | Chromium 158.0.8127.108 on Windows |

The Windows sandbox denied pnpm 12.25.1 access to its AppData store operation lock. Dependency materialization used pnpm 12.5.0 in a temporary workspace against the same lockfile. The root package manager pin remains 12.25.1. The frozen install was re-verified with the official pnpm 12.25.1 on 2026-12-09 against this lockfile.

## Reference screen

“Presenta tu mejor idea” is a 90-second synthetic challenge. The same card provides an explanation, a sample name field, consent, and a start button. An empty or whitespace-only name and missing consent keep Start disabled. Validation appears on blur. The confirmation offers Cancel and Confirm, and success produces a dismissible notification. The experiment uses local form state and synthetic content throughout.

## Design tokens integration

SkillCheck UI consumes its existing CSS tokens and public component styles directly. Chakra uses `createSystem`, a scoped CSS variable root and a dedicated prefix. Its brand palette maps the seven official colors and its interactive slots alias the existing semantic colors. Material UI uses `createTheme`, `colorSchemes`, prefixed native CSS color variables, and component overrides for Button, TextField and Dialog.

All three use Poppins, the same surface and foreground tokens, and the same spacing and radius source. Destructive, muted, error and interactive colors come from the shared semantics. [Chakra theming](https://chakra-ui.com/docs/theming/overview) · [Material UI native color](https://mui.com/material-ui/customization/css-theme-variables/native-color/)

## Light and dark themes

SkillCheck owns the stored preference and applies the initial document attribute through its startup script. Chakra follows resolved CSS tokens within its provider scope. Material UI scopes its light and dark CSS schemes to a route attribute driven by the same provider. Changing to system mode lets the operating system determine the active palette.

## Accessibility and keyboard interaction

The experiment checks programmatic labels and validation, actionable consent, disabled gating, keyboard opening and dismissal, forward and reverse focus cycling, Escape, focus restoration, and accessible success feedback. The fixed inputs for responsive verification are 360, 768 and 1280 CSS pixels. Reduced motion is enabled in the browser test.

Chromium passed the reference flow in all six route and theme combinations, including submit from the name field, Cancel, Escape, confirmation, and keyboard dismissal of the success notice. All 18 route, theme and width combinations had no horizontal overflow. Axe reported zero detected violations in the 18 resting states and six open dialogs. The script observed no browser console or runtime errors and confirmed that direct visits fetched only the selected lazy route entry. The SkillCheck loading spinner had no active animation under reduced motion. The separate package contrast check measured 118 token pairs, with text minima of 4.79:1 in both themes and control minima of 3.45:1 in light and 4.58:1 in dark.

## Measured bundle sizes

Cold bytes include HTML, JavaScript and CSS for the shell plus the selected route's static dependency closure. Exclusive files appear in one route's closure. Shared files appear in at least two. Each file is counted once per closure. Referenced font files are measured separately because a browser selects formats and Unicode subsets, and the complete build total includes the manifest. Gzip is computed with `gzipSync` independently for each file. HTTP headers, cache behavior, transfer negotiation, parse time and runtime performance are outside this measure.

Values are **raw / gzip bytes** from the final production build.

| Route | Cold payload | JavaScript | Exclusive JS/CSS/HTML | Shared JS/CSS/HTML |
| --- | ---: | ---: | ---: | ---: |
| `#/ui` | 355,145 / 110,347 | 335,419 / 105,668 | 6,426 / 2,157 | 348,719 / 108,190 |
| `#/chakra` | 694,053 / 199,444 | 674,327 / 194,765 | 322,234 / 81,701 | 371,819 / 117,743 |
| `#/mui` | 584,928 / 182,120 | 565,202 / 177,441 | 213,109 / 64,377 | 371,819 / 117,743 |

Each closure contains **18,859 / 4,178** bytes of CSS and **867 / 501** bytes of HTML. All three share the app entry, stylesheet, shared challenge chunk and HTML. Chakra and Material UI also share an Emotion chunk. Each route has one exclusive JavaScript chunk.

The **18 referenced font files** total **370,076 / 370,294** bytes as a set of delivery alternatives. The **complete build** is **1,292,278 / 637,170** bytes across 27 files, including all routes, font files and the manifest.

## Developer experience and implementation effort

Physical source lines can be reproduced by counting `SkillCheckReference.tsx`, `ChakraDemo.tsx` and `MuiDemo.tsx`, plus each route's dedicated theme file where present. Shared code and the full gallery are excluded from those adapter counts. Line counts describe the integration surface and are independent of elapsed engineering time.

SkillCheck's native-facing field props and existing semantic styles permit direct composition. Chakra exposes styling props and tokenized recipes, and its compound dialogs and controls use explicit slots. Material UI centralizes component defaults and overrides, and external CSS colors require the native color configuration and an explicit provider scope. Both external systems add a theme adapter to keep palette and focus behavior aligned with the product.

## Comparison table

| System | Reference route / theme lines | Additional runtime packages | Theme customization and maintenance | Observed accessibility |
| --- | ---: | --- | --- | --- |
| SkillCheck UI | 34 / 0 | Workspace UI package | Direct semantic CSS and shared product contracts. Product team owns component behavior. | Keyboard flow passed, 0 axe violations in 8 scans |
| Chakra UI | 73 / 68 | Chakra UI and Emotion React | Scoped token system, recipes and compound component slots. Review Chakra theming and Ark behavior when upgrading. | Keyboard flow passed, 0 axe violations in 8 scans |
| Material UI | 72 / 73 | Material UI, Emotion React and Emotion Styled | Scoped color schemes, component overrides and a scheme attribute on the body-portaled dialog. Review MUI theme and modal APIs when upgrading. | Keyboard flow passed, 0 axe violations in 8 scans |

Shared React, React DOM and React Router are excluded from the additional runtime packages column. The app shell consumes SkillCheck UI on every route, and the SkillCheck gallery adds 115 source lines. The smaller SkillCheck payload is a measured outcome for this build. Library-wide size and speed depend on the feature set, toolchain and runtime environment.

## Final architectural decision

Keep `@skillcheck/ui` as the product component library. It owns SkillCheck's shared contracts, tokens and theme behavior. Chakra UI and Material UI remain lab-only implementations for the academic comparison. Their package-specific overrides and dependencies stay inside `apps/ui-labs`.

## Limitations and reproducibility

Run the lab's `check`, `size` and `test:browser` scripts using the [laboratory instructions](../../apps/ui-labs/README.md). Run the shared UI package check to reproduce its token contrast measurements.

The automated scans apply to the exercised page states of this build. Manual screen reader testing, alternative browser engines and native WebViews require separate verification. The experiment uses a single challenge and measures bytes rather than real network or interaction latency.
