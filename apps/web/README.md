# SkillCheck web client

The React and TypeScript app displays the Spanish challenge catalog from `GET /api/v1/challenges`. Its Vite build writes `apps/web/dist` for the web image, Capacitor and Tauri.

## Local development

Use Node.js 24.15 or newer in the 24.x line, pnpm 12.25.1, and the repository's Docker and Python prerequisites.

```sh
pnpm install --frozen-lockfile
node scripts/demo.mjs backend
pnpm --dir apps/web run dev
```

Open `http://127.0.0.1:5173`. Vite forwards `/api/v1` requests to Gateway on port 8081. Leave `VITE_API_BASE_URL` unset for browser builds. Run `pnpm --dir apps/web run check` for lint, type checking, catalog tests, and the production bundle.

## Production image

```sh
docker build -f apps/web/Dockerfile -t skillcheck-web:dev .
node scripts/demo.mjs start
node scripts/demo.mjs check
```

The demo serves the catalog on `http://127.0.0.1:8080`. The image serves static files from `/usr/share/nginx/html` on port 80. Its Nginx configuration uses the Compose `gateway` service for same-origin API calls. See the [infrastructure runbook](../../infra/README.md) for the registry overlay.

## Native builds

Set `VITE_API_BASE_URL` to the approved Gateway origin before building the native bundle. Capacitor copies `apps/web/dist` and Tauri builds it through its wrapper. Gateway must allow the exact WebView origin. Follow the [Android build instructions](../mobile/README.md) and [Windows build instructions](../desktop/README.md) for platform-specific requirements.
