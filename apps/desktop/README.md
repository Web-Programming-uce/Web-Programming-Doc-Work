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

The wrapper in `build-client.mjs` builds the React app, packages `apps/web/dist` and configures CSP for the selected API, WebSocket and identity origins. The base Tauri config uses the static `ui/` placeholder for DEV when `apps/web/package.json` is absent. QA and PROD packaging requires the shared React build. The native OAuth commands are scoped to the local main window.

## Native OAuth

Use a dedicated public Windows OpenID Connect client in Keycloak. Enable Standard Flow, require PKCE S256, and disable Implicit Flow, Direct Access Grants and client authentication. Use separate approved QA and PROD realm and client registrations. For the bundled disposable realm use `VITE_AUTH_MODE=oidc`, `VITE_OIDC_AUTHORITY=http://127.0.0.1:8180/realms/skillcheck` and `VITE_OIDC_CLIENT_ID=skillcheck-windows`. Protected builds require the corresponding approved HTTPS authority and API origin. Pass public settings before invoking the build wrapper.

Register `http://127.0.0.1/oauth/callback` as an exact IPv4 loopback redirect in Keycloak 26.8.2. Keycloak's native loopback matching normalizes the runtime port. The app binds only IPv4 loopback on an operating-system-assigned port before opening the system browser. Register the exact packaged WebView origin shown by the build, currently `http://tauri.localhost`, under Web Origins for token exchange and refresh. The local callback is independent of the Keycloak Web Origins and Gateway API allowlist. Validate the actual redirect matching and CORS behavior in each external environment. [RFC 8252 §7.3](https://www.rfc-editor.org/rfc/rfc8252.html#section-7.3)

The callback accepts one matching OAuth response on the bound port and closes the listener. Invalid requests leave the pending attempt available. Cancel in the app to close the listener early. Closing the external browser without returning to the app can leave the sign-in pending until its five-minute deadline. The desktop window keeps the OAuth transaction and tokens in memory. Sign-out clears the local session and opens the provider's end-session confirmation in the system browser. The logout URL carries the public client ID.

## Microphone and CSP (WP-107)

WebView2 serves the app from `http://tauri.localhost`, which Chromium treats as a secure context, so `getUserMedia` is available. The base CSP in `src-tauri/tauri.conf.json` adds:

- `media-src 'self' blob: mediastream:` for playback of recorded audio (`blob:`) and live microphone streams;
- `ws://127.0.0.1:8081` in `connect-src` for the `/ws/attempts` WebSocket forwarded by the gateway (WP-105).

`build-client.mjs` replaces every `http://127.0.0.1:8081` with the approved API origin and every `ws://127.0.0.1:8081` with its WebSocket origin: `wss://<host>` for an HTTPS origin (QA and PROD, which must be HTTPS) and `ws://` only for the DEV loopback HTTP origin. Scripts stay limited to `script-src 'self'`, so pages must not use inline scripts.

The first `getUserMedia` call shows a WebView2 prompt for `http://tauri.localhost`; WebView2 remembers the decision across restarts. Windows must also allow desktop apps to use the microphone (Settings > Privacy & security > Microphone > "Let desktop apps access your microphone"); when it does not, WebView2 may still report the permission as `granted` while `getUserMedia` fails with `NotAllowedError`, so the client must handle that error. The device procedure and evidence are in [native-mic-test.md](../../docs/sprint-3/native-mic-test.md); `python scripts/check_native_permissions.py` checks the CSP.

## Existing verification

Use `cargo test --locked --manifest-path apps/desktop/src-tauri/Cargo.toml --lib` for the native OAuth validation and loopback socket tests. Use a built Windows app with the authorized provider for browser and WebView2 acceptance.

On 02 December 2026, the Windows 11 x64 DEV shell passed Cargo check and window launch. The release build generated the executable, MSI and NSIS files. Installer execution, code signing and API connectivity remain pending.
