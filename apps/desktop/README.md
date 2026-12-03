# SkillCheck Windows desktop

Tauri 2 packages the shared React build in a native Windows window using WebView2.

## Build and run

Use Node.js 24.15 or newer in the 24.x line, pnpm 12.25.1, the stable Rust MSVC toolchain, C++ Build Tools, Windows SDK and WebView2. Run these from the repository root:

```powershell
pnpm install --frozen-lockfile
pnpm --filter @skillcheck/desktop check
pnpm --filter @skillcheck/desktop build:exe
.\apps\desktop\src-tauri\target\release\skillcheck-desktop.exe
```

Use `pnpm --filter @skillcheck/desktop dev` for a development launch or `build` for Windows installer bundles. Set `SKILLCHECK_ENV=QA` or `PROD` and pass the approved HTTPS origin in `VITE_API_BASE_URL` for release candidates. DEV defaults to `http://127.0.0.1:8081`.

The wrapper in `build-client.mjs` builds the React app, packages `apps/web/dist` and configures the CSP for the selected API origin. The base Tauri config uses the static `ui/` placeholder for DEV when `apps/web/package.json` is absent. QA and PROD packaging requires the shared React build. Capabilities remain limited to `core:default` on the main window.

## Existing verification

On 02 December 2026, the Windows 11 x64 DEV shell passed Cargo check and window launch. The release build generated the executable, MSI and NSIS files. Installer execution, code signing and API connectivity remain pending.
