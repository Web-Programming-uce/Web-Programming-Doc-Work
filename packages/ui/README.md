# SkillCheck UI

`@skillcheck/ui` is a private workspace package for SkillCheck components, design tokens, and React theme. The package exports TypeScript source for a workspace app to bundle and uses React 19 from the consumer.

## Installation

Run `pnpm install` from the repository root. When integrating a workspace app, add `"@skillcheck/ui": "workspace:*"` to its dependencies and regenerate the workspace lockfile. Each app supplies `react` and its renderer.

## Styles

For a plain CSS app, import the tokens, fonts, and component styles in the app's CSS entry.

```css
@import "@skillcheck/ui/fonts.css";
@import "@skillcheck/ui/tokens.css";
@import "@skillcheck/ui/components.css";

body {
  background: var(--sc-color-background);
  color: var(--sc-color-text);
  font-family: var(--sc-font-sans);
}

:focus-visible {
  outline: var(--sc-focus-width) solid var(--sc-color-focus);
  outline-offset: var(--sc-focus-offset);
}
```

The font stylesheet bundles Poppins at weights 400, 600 and 700 through Fontsource. The app serves the resulting font files locally. Tokens use the `--sc-` prefix. Use the semantic `--sc-color-*` roles for UI, and use `--sc-brand-*` when the exact brand palette is needed.

## Tailwind CSS v4

In the app's CSS entry processed by Tailwind v4, import the Tailwind stylesheet, the UI theme, the local fonts, and the component styles.

```css
@import "tailwindcss";
@import "@skillcheck/ui/tailwind-theme.css";
@import "@skillcheck/ui/fonts.css";
@import "@skillcheck/ui/components.css";
```

The UI theme imports the shared tokens and defines utilities such as `bg-ui-background`, `text-ui-text`, `font-ui`, `rounded-ui-md`, and `min-h-ui-target`. Semantic utilities resolve to the active palette automatically. Use `dark:` for conditional styles that need an explicit variant. The component sheet uses the `components` cascade layer and the `sc-ui-` class prefix. Tailwind utilities on a component's `className` can override its layered styles. The app supplies the Tailwind toolchain and owns global styles, including its defaults, Preflight and which source paths Tailwind scans.

For WP-99, register the shared dark variant once and migrate the app's hard-coded colors and focus styles as part of its Tailwind integration. Existing app CSS may still win through cascade order or specificity. Use one React instance and mount one provider in the host so all consumers agree on the document theme.

## Theme

Mount `ThemeProvider` around the client app and use `useTheme()` in descendants.

```tsx
import { ThemeProvider, useTheme } from "@skillcheck/ui";

function ThemeControls() {
  const { theme, setTheme } = useTheme();
  return (
    <fieldset>
      <legend>Theme</legend>
      {(["light", "dark", "system"] as const).map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={theme === option}
          onClick={() => setTheme(option)}
        >
          {option}
        </button>
      ))}
    </fieldset>
  );
}

export function App() {
  return (
    <ThemeProvider>
      <ThemeControls />
    </ThemeProvider>
  );
}
```

`theme` is the selected preference and `resolvedTheme` is the effective palette. A missing or unrecognized setting defaults to `system`. System mode follows changes to `prefers-color-scheme`, with a light fallback if `matchMedia` is unavailable. The provider updates `<html data-theme="light|dark">`. It persists choices under `skillcheck-theme` when local storage is available. A failed write keeps the current choice in memory.

### Apply the theme before first paint

Insert the exported `themeInitScript` string as the content of a classic inline script in the document head, ahead of style and app scripts. Add `skillcheckTheme` to the app's Vite plugin list to inject it in development and in production builds. This example uses Node 24, the SkillCheck web toolchain, to load the TypeScript export from the Vite config.

```ts
import { themeInitScript } from "@skillcheck/ui/theme-init-script";
import type { Plugin } from "vite";

const skillcheckTheme: Plugin = {
  name: "skillcheck-theme",
  transformIndexHtml: {
    order: "pre",
    handler: () => [
      { tag: "script", children: themeInitScript, injectTo: "head-prepend" },
    ],
  },
};
```

Keep the script synchronous. If the host uses a strict Content Security Policy, allow this exact inline script with its CSP hash or nonce.

## Component catalog

Import components and their prop types from `@skillcheck/ui`. Component styles read the current document tokens, so switching themes through the host's `ThemeProvider` updates every component.

| Component | Main props and usage |
| --- | --- |
| `Button` | `variant` accepts `primary`, `secondary`, `ghost`, or `danger`. `size` accepts `sm`, `md`, or `lg`. `loading` sets `aria-busy` and disables native activation. Keep a meaningful button label while loading. The default type is `button`. |
| `TextField` | Native input props with `label`, `helpText`, and `error`. Use `type`, `autoComplete`, and `inputMode` as needed. |
| `Select` | Native select props and option children with `label`, `helpText`, and `error`. |
| `Checkbox` | Native checkbox props with `label`, `helpText`, and `error`. Use `checked` or `defaultChecked`. |
| `Card` | A styled container accepting native div props. Supply the heading and other semantics in its children. |
| `Badge` | Visible text with `neutral`, `success`, `warning`, `info`, or `error` styling. |
| `RankBadge` | Pass a `rank` and optionally a localized `label`. Each rank has distinctive text, color and a decorative icon. |
| `Skeleton` | Decorative placeholder with `text`, `block`, or `circle` shape and optional `style` sizing. |
| `Spinner` | Decorative indicator in `sm`, `md`, or `lg`. Put loading semantics on the parent when needed. |
| `ProgressRing` | Requires `label` and `value`. `min` and `max` default to 0 and 100. Values are clamped, and invalid ranges fall back to 0–100. Use `valueText` for meaningful units when needed. |
| `TimerDisplay` | Requires `label` and `seconds`. `announceEverySeconds` opts into a separate polite status, and `formatAnnouncement` localizes it. The visible timer remains silent as it updates. |
| `Modal` | Controlled through `open` and `onOpenChange`. Supply `title` and children. Use `role="alertdialog"` with a short `description` for urgent confirmation. |
| `Toast` | Supply `message`, optional feedback `variant`, and `onDismiss` to render a close button. |
| `ToastRegion` | Maintain a collection of `toasts` with stable unique IDs. `onDismiss` receives an ID, and `label` names the notification region. |

```tsx
import { Badge, Button, Card, ProgressRing, RankBadge, TimerDisplay } from "@skillcheck/ui";

export function ChallengeSummary() {
  return (
    <Card>
      <h2>Interview practice</h2>
      <Badge variant="success">Completed</Badge>
      <RankBadge rank="gold" />
      <ProgressRing label="Challenge progress" value={75} />
      <TimerDisplay label="Time remaining" seconds={65} announceEverySeconds={15} />
      <Button variant="secondary" size="sm">Review feedback</Button>
    </Card>
  );
}
```

The current rank ranges are Iron 0–19, Bronze 20–39, Silver 40–59, Gold 60–74, Platinum 75–89, and Diamond 90–100. Use the assigned rank from WP-117 or the backend contract as appropriate. These components present existing values. WP-100 supplies the elapsed or remaining time for recording.

### Forms

Fields retain native keyboard interaction, validation, refs and events. Supply an explicit `id` for external references or let the component generate it. The visible label uses that ID, and both help and error messages join any consumer-provided `aria-describedby`. A field with an error receives `aria-invalid="true"`. For multiple controls with errors, direct focus to the first invalid field or provide a form-level error summary.

```tsx
// React Hook Form, using native names, refs and events.
<TextField
  {...register("email")}
  label="Email"
  type="email"
  required
  autoComplete="email"
  error={errors.email?.message}
/>

// Formik, using controlled value or checked state and native events.
<Select label="Language" {...formik.getFieldProps("language")}>
  <option value="es">Spanish</option>
  <option value="en">English</option>
</Select>
<Checkbox
  label="Remember my language"
  {...formik.getFieldProps({ name: "rememberLanguage", type: "checkbox" })}
/>

// Native uncontrolled fields also work inside a form.
<TextField label="Title" name="title" defaultValue="Interview practice" />
```

React Hook Form and Formik belong to the consuming app. The package tests the native ref, value, form data and event contracts their bindings use.

### Dialog focus and notifications

```tsx
const keepEditing = useRef<HTMLButtonElement>(null);
const [open, setOpen] = useState(false);

<Button onClick={() => setOpen(true)}>Discard draft</Button>
<Modal
  open={open}
  onOpenChange={setOpen}
  title="Discard draft?"
  role="alertdialog"
  description="Your unsaved changes will be lost."
  initialFocusRef={keepEditing}
>
  <Button ref={keepEditing} onClick={() => setOpen(false)}>Keep editing</Button>
  <Button variant="danger" onClick={discardDraft}>Discard</Button>
</Modal>
```

The native modal places the dialog in the top layer and makes the document background inert. The component cycles focus with Tab and Shift+Tab, requests closure on Escape, and restores focus on close or unmount. Use `returnFocusRef` when a programmatic opener or a replacement element should regain focus. If no control can receive focus, the title is the fallback. The close button is shown by default. Set `closeLabel` to customize its text or to `null` when the dialog already supplies another visible close action. Keep interactive portal content within the native dialog element.

```tsx
const [toasts, setToasts] = useState<ToastEntry[]>([]);

<Button onClick={() => setToasts([{ id: "saved", variant: "success", message: "Draft saved." }])}>
  Save draft
</Button>
<ToastRegion
  toasts={toasts}
  onDismiss={(id) => setToasts((items) => items.filter((item) => item.id !== id))}
/>
```

Mount the region before adding messages. It uses a persistent polite status for success, information and warning messages and an assertive alert for errors. Visible notifications inside the region have no additional live role. Use meaningful message text and localize dismissal labels as needed. Toasts persist by default. Set `durationMs` for optional auto-dismiss with an `onDismiss` handler. The countdown restarts on leaving the toast or moving focus away.

## Accessibility and checks

- Pair `text`, `text-muted`, `link`, `success-text`, and `accent-text` with the background or surface roles. Underline inline links, and include a text label for status indicators.
- Use `on-primary` and `on-danger` for text on their button states. Use `danger-text` for field errors on a surface. Use `control-border` for visible outlines around controls. Use `focus` with an outline offset so the surrounding surface remains adjacent to the focus ring.
- **Do not use `#F2995B` as text on light backgrounds without checking the contrast.** Use `accent-text` for text on a surface and `on-accent` for text on the orange fill. Orange fills on light surfaces need a contrasting boundary when the fill identifies an interactive control.
- Size actionable controls with `--sc-min-target-size` where practical and use the motion tokens to honor reduced-motion preferences.

Run the package checks from the repository root.

```sh
pnpm --filter @skillcheck/ui check
pnpm --filter @skillcheck/ui test
node scripts/check-contrast.mjs
```

The contrast script checks token pairings in both themes using WCAG relative luminance, including danger states and rank labels. It requires 4.5:1 for ordinary text and 3:1 for essential control borders, fills and indicators. Vitest, Testing Library and vitest-axe cover DOM semantics and interactions. JSDOM cannot certify WCAG compliance or replicate native dialog behavior, rendered contrast, assistive technology, or WebView focus. Verify the integrated screens for keyboard navigation, actual announcements, zoom and high contrast on supported platforms.
