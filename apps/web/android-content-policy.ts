import type { Plugin } from "vite";

export function androidContentPolicy(env: Record<string, string>): Plugin {
  const origins = new Set<string>(["'self'"]);
  if (env.VITE_API_BASE_URL) {
    const api = new URL(env.VITE_API_BASE_URL);
    origins.add(api.origin);
    origins.add((api.protocol === "https:" ? "wss://" : "ws://") + api.host);
  }
  if (env.VITE_AUTH_MODE === "oidc") origins.add(new URL(env.VITE_OIDC_AUTHORITY).origin);
  const policy = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    "media-src 'self' blob: mediastream:",
    "connect-src " + [...origins].join(" "),
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");
  return {
    name: "skillcheck-android-content-policy",
    apply: "build",
    transformIndexHtml: {
      order: "post",
      handler: () => [{
        tag: "meta",
        attrs: { "http-equiv": "Content-Security-Policy", content: policy },
        injectTo: "head-prepend",
      }],
    },
  };
}
