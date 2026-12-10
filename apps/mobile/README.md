# SkillCheck Android

Jordan Sanchez Velarde retains WP-89 ownership. Darwin Toapanta implemented this emergency recovery for the Scrum team.

The Android app uses Capacitor 8.6.3 with application ID `edu.uce.skillcheck.mobile`, Java 21 and Android SDK 36. It packages the same `apps/web/dist` bundle used by SkillCheck web and desktop. The WebView origin is `https://localhost`, which must be included in the exact Gateway CORS allowlist.

```sh
pnpm install --frozen-lockfile
export VITE_CLIENT_PLATFORM=android
pnpm --dir apps/web run build
pnpm --dir apps/mobile exec cap sync android
cd apps/mobile/android
bash gradlew --no-daemon assembleDebug
```

Set `VITE_DEPLOYMENT_ENV` and `VITE_API_BASE_URL` before building. Use the approved DEV host HTTPS origin on physical devices, AWS Academy HTTPS ingress for QA and the approved HTTPS production origin for PROD. The debug APK is produced at `android/app/build/outputs/apk/debug/app-debug.apk` relative to this directory. Use the project Gradle wrapper.

For an explicitly authorized synthetic-data emulator session, build React with `VITE_API_BASE_URL=http://10.0.2.2:8081`, sync, and pass `-PskillcheckEmulatorHttp=true` to `assembleDebug`. This opt-in allows mixed content only in that debug variant and limits cleartext network access to the Android emulator host alias. The default debug build and release variants require HTTPS. Physical-device testing requires an approved reachable HTTPS origin and does not use the emulator exception.

Sync, APK assembly and device verification require the Android-targeted frontend output. See the [product acceptance checklist](../../docs/sprint-2/product-acceptance.md).

## Native OAuth

The packaged client uses the Android system browser and Authorization Code with S256 PKCE. Set `VITE_AUTH_MODE=oidc`, `VITE_OIDC_AUTHORITY` to the administrator-provided HTTPS realm issuer, and `VITE_OIDC_CLIENT_ID` to the environment's Android public client ID. Keep DEV, QA and PROD clients separate. The emulator HTTP opt-in above applies to the API origin only. OAuth requires a reachable HTTPS issuer.

Export the same `VITE_DEPLOYMENT_ENV`, `VITE_AUTH_MODE`, `VITE_OIDC_AUTHORITY` and `VITE_OIDC_CLIENT_ID` to the web build and Gradle invocation. Gradle embeds the public issuer and client ID in the APK, and the native bridge checks both before opening the browser. The bridge also requires the configured issuer in the returned callback.

Register the exact redirect URI `edu.uce.skillcheck.mobile:/oauth/callback` on the Android public client. Enable Standard Flow and require PKCE S256. Keep implicit flow, direct access grants and client authentication disabled. Configure the client's Web Origins with the exact Android WebView origin `https://localhost` so the app can redeem the code and refresh tokens. Gateway must also allow this origin for authenticated API calls.

The Android callback activity forwards only a matching, unexpired response to the pending in-memory request. The app clears local tokens when signing out and opens the provider's logout screen in the browser. If the user closes the browser, they can cancel in the app or let the request expire. An app process restart discards the transaction. The WebView receives tokens through the OAuth exchange and keeps them in memory. Its main page URL and bridge diagnostics carry no returned callback data.

For device acceptance, open the default browser from the app, sign in and confirm that the one-time redirect returns to the current app. Repeat for registration, cancellation, duplicate and incorrect-state callbacks, expiry, refresh and logout. The callback scheme is private to the app by convention. PKCE and state validation remain required because Android may allow another app to register the same scheme. [RFC 8252](https://www.rfc-editor.org/rfc/rfc8252.html) · [Capacitor 8 native code](https://capacitorjs.com/docs/v8/android/custom-code)

## Microphone (WP-107)

Oral challenges record audio in the WebView with `getUserMedia` and `MediaRecorder`. The manifest declares:

- `android.permission.RECORD_AUDIO` (dangerous permission, granted by the user at runtime);
- `android.permission.MODIFY_AUDIO_SETTINGS` (normal permission, granted at install). Capacitor 8.6.3 `BridgeWebChromeClient.onPermissionRequest` requests it together with `RECORD_AUDIO` and grants the WebView microphone only when both are granted, so it is required;
- `android.hardware.microphone` with `required="false"`, so devices without a microphone can still install the app.

Runtime flow, verified on a Xiaomi 21121210G (Android 13, API 33): the first `getUserMedia` call shows the system dialog "Allow SkillCheck to record audio?" (While using the app / Only this time / Don't allow). Denying rejects `getUserMedia` with `NotAllowedError`; re-allowing from Settings > Apps > SkillCheck > Permissions > Microphone works without a new dialog. The WebView origin `https://localhost` is a secure context.

Notes for the recording screen:

- The Android WebView reports `navigator.permissions.query({ name: "microphone" })` as `prompt` even after the user granted the permission. Do not rely on it; call `getUserMedia` and handle the error.
- During a phone call recording continues without an error but only captures the user's side; Android does not give apps the call audio.

`python scripts/check_native_permissions.py` checks the manifest entries. The device procedure and evidence are in [native-mic-test.md](../../docs/sprint-3/native-mic-test.md).
