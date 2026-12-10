# SkillCheck UI library laboratory

This standalone academic experiment compares SkillCheck UI, Chakra UI v3, and Material UI on the same synthetic challenge. The product clients keep their existing dependency graph and entry points. The lab uses local state and local font assets. It never records audio, requests microphone access, or sends form data to a service.

## Run locally

Use Node.js 24 and the repository-pinned pnpm 12.25.1. From the repository root, run:

```sh
pnpm install --frozen-lockfile
pnpm --dir apps/ui-labs dev
```

Open the URL Vite prints. The hash router redirects the empty route to `#/ui` and shows a recovery link for an unknown route.

| Route | Content |
| --- | --- |
| `#/ui` | The reference challenge and an interactive gallery of SkillCheck components |
| `#/chakra` | The same challenge rendered with Chakra UI |
| `#/mui` | The same challenge rendered with Material UI |

Tab reaches the skip link, route navigation, theme selector, and active demo controls. The challenge starts only after entering a nonblank sample name and checking consent. The confirmation opens from the start button. Escape and Cancel return to the start button, and Confirm displays a dismissible success notification.

## Architecture

Each route is a dynamic import in `src/main.tsx`. The common shell, shared challenge state and copy, and reference card layout give all three implementations the same behavior. Each route uses its library's controls, card, dialog and notification styling. The SkillCheck gallery adds product component examples below the reference card.

SkillCheck's existing `ThemeProvider` owns light, dark and system preferences. The Vite HTML hook emits `themeInitScript` before the application entry. All routes consume the package's tokens, Poppins and component styles. Chakra scopes its custom system variables and portal to its route, with preflight and its global reset disabled. Material UI uses prefixed CSS variables and browser-native color aliases. The route and its body-portaled dialog receive the resolved scheme independently, so Material UI can isolate the background and lock page scrolling while the dialog is open.

The [comparison report](../../docs/frontend/ui-kits-comparison.md) contains the measured results and the architectural decision.

## Verification and bundle measurement

```sh
pnpm --dir apps/ui-labs check
pnpm --dir apps/ui-labs size
node apps/ui-labs/scripts/size-report.mjs --json
```

`check` runs ESLint, TypeScript, the shared state tests and the production build. `size` rebuilds and reads the final files and Vite manifest. The report follows static imports from the HTML entry and one selected lazy route. It counts JS, CSS and HTML once per route, and reports referenced assets separately. It groups files according to whether one or more routes use them. Gzip is calculated per file with Node's default compression settings. The build total includes all routes, assets and the manifest.

For the browser checks, install Playwright's compatible Chromium, or point `UI_LABS_BROWSER` at a local Chromium executable.

```sh
pnpm --dir apps/ui-labs exec playwright-core install chromium
pnpm --dir apps/ui-labs test:browser
```

The browser script serves the production build on loopback, checks the hash routes and keyboard flow, and runs axe in both themes at 360, 768 and 1280 px. It prints the temporary directory with the captured screens. Run `pnpm --filter @skillcheck/ui check` to reproduce the shared package's token contrast checks.

Bundle bytes describe this exact lab configuration. Fonts use browser-selected subsets and compression depends on server settings. Chromium and axe cover the tested page states. Assistive technology, other browser engines and packaged WebViews require their own verification.
