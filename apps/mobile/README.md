# SkillCheck Android

Jordan Sanchez Velarde retains WP-89 ownership. Darwin Toapanta implemented this emergency recovery for the Scrum team.

The Android app uses Capacitor 8.6.3 with application ID `edu.uce.skillcheck.mobile`, Java 21 and Android SDK 36. It packages the same `apps/web/dist` bundle used by SkillCheck web and desktop. The WebView origin is `https://localhost`, which must be included in the exact Gateway CORS allowlist.

```sh
pnpm install --frozen-lockfile
VITE_API_BASE_URL=https://approved-ingress.example pnpm --dir apps/web run build
pnpm --dir apps/mobile exec cap sync android
cd apps/mobile/android
bash gradlew --no-daemon assembleDebug
```

Use the approved DEV host HTTPS origin on physical devices, AWS Academy HTTPS ingress for QA and the approved HTTPS production origin for PROD. Replace the example URL at build time. The debug APK is produced at `android/app/build/outputs/apk/debug/app-debug.apk` relative to this directory. Use the project Gradle wrapper.

For an explicitly authorized synthetic-data emulator session, build React with `VITE_API_BASE_URL=http://10.0.2.2:8081`, sync, and pass `-PskillcheckEmulatorHttp=true` to `assembleDebug`. This opt-in allows mixed content only in that debug variant and limits cleartext network access to the Android emulator host alias. The default debug build and release variants require HTTPS. Physical-device testing requires an approved reachable HTTPS origin and does not use the emulator exception.

The generated native project is present. The shared React package is pending integration into `develop`. Sync, APK assembly and device verification require that frontend output. See the [product acceptance checklist](../../docs/sprint-2/product-acceptance.md).
