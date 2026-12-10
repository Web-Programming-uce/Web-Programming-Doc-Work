FROM node:24-bookworm-slim AS build

WORKDIR /workspace
RUN corepack enable
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY apps/web/package.json ./apps/web/package.json
COPY apps/mobile/package.json ./apps/mobile/package.json
COPY apps/desktop/package.json ./apps/desktop/package.json
COPY packages/ui/package.json ./packages/ui/package.json
COPY packages/shared/package.json ./packages/shared/package.json
RUN pnpm --filter @skillcheck/web install --frozen-lockfile

COPY apps/web/index.html apps/web/tsconfig.json apps/web/vite.config.ts ./apps/web/
COPY apps/web/build-environment.ts apps/web/theme-startup.ts apps/web/android-content-policy.ts ./apps/web/
COPY apps/web/src/ ./apps/web/src/
COPY packages/ui/ ./packages/ui/
COPY packages/shared/src/ ./packages/shared/src/
ARG VITE_DEPLOYMENT_ENV=development
ARG VITE_AUTH_MODE
ARG VITE_OIDC_AUTHORITY
ARG VITE_OIDC_CLIENT_ID
ENV VITE_API_BASE_URL=""
RUN pnpm --dir apps/web run build

FROM nginx:1.30-alpine
# Keep the patched stable package line and apply newer OS updates when available.
RUN apk upgrade --no-cache

ARG VITE_DEPLOYMENT_ENV=development
ARG VITE_OIDC_AUTHORITY
ENV SKILLCHECK_ENV=development \
    SKILLCHECK_CSP_OIDC_ORIGIN="" \
    SKILLCHECK_CSP_WS_ORIGINS="" \
    SKILLCHECK_IMAGE_ENV=$VITE_DEPLOYMENT_ENV \
    SKILLCHECK_IMAGE_OIDC_AUTHORITY=$VITE_OIDC_AUTHORITY \
    NGINX_ENVSUBST_FILTER="^(SKILLCHECK_CSP_OIDC_ORIGIN|SKILLCHECK_CSP_WS_ORIGINS)$"
COPY infra/nginx/web.conf /etc/nginx/templates/default.conf.template
COPY --chmod=755 infra/nginx/15-skillcheck-config.sh /docker-entrypoint.d/15-skillcheck-config.sh
COPY --from=build /workspace/apps/web/dist/ /usr/share/nginx/html/
EXPOSE 80
