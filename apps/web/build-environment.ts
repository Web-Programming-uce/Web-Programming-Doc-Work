export function validateBuildEnvironment(env: Record<string, string>, command: "build" | "serve") {
  const target = env.VITE_DEPLOYMENT_ENV || "development";
  const platform = env.VITE_CLIENT_PLATFORM || "web";
  const mode = env.VITE_AUTH_MODE || "disabled";

  if (!["development", "test", "qa", "production"].includes(target)) {
    throw new Error("VITE_DEPLOYMENT_ENV must be development, test, qa or production.");
  }
  if (!["web", "android", "windows"].includes(platform)) {
    throw new Error("VITE_CLIENT_PLATFORM must be web, android or windows.");
  }
  if (!["disabled", "mock", "oidc"].includes(mode)) {
    throw new Error("VITE_AUTH_MODE must be disabled, mock or oidc.");
  }

  const protectedTarget = target === "qa" || target === "production";
  if (protectedTarget && mode !== "oidc") {
    throw new Error("QA and production builds require VITE_AUTH_MODE=oidc.");
  }
  if (mode === "mock" && (command === "build" || platform !== "web")) {
    throw new Error("Mock authentication is available only from the development web server.");
  }
  if (mode === "oidc") {
    const authority = parseUrl(env.VITE_OIDC_AUTHORITY, "VITE_OIDC_AUTHORITY", protectedTarget || platform === "android");
    if (authority.pathname === "/" || authority.pathname.endsWith("/") ||
        !env.VITE_OIDC_CLIENT_ID?.trim() || /\s/.test(env.VITE_OIDC_CLIENT_ID)) {
      throw new Error("OIDC requires a realm issuer without a trailing slash and a public client ID.");
    }
    if (platform !== "web" && !/\/realms\/[A-Za-z0-9._-]+$/.test(authority.pathname)) {
      throw new Error("Native OIDC requires an exact Keycloak realm issuer.");
    }
  }
  if (env.VITE_API_BASE_URL || (protectedTarget && platform !== "web")) {
    const androidEmulator = target === "development" && platform === "android";
    const api = parseUrl(env.VITE_API_BASE_URL, "VITE_API_BASE_URL", protectedTarget, androidEmulator);
    if (api.pathname !== "/") throw new Error("VITE_API_BASE_URL must be an origin without a path.");
  }
}

function parseUrl(value: string | undefined, name: string, httpsOnly: boolean, androidEmulator = false): URL {
  let url: URL;
  try {
    url = new URL(value ?? "");
  } catch {
    throw new Error(name + " must be an absolute URL.");
  }
  const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  const emulatorHost = androidEmulator && url.hostname === "10.0.2.2";
  const permittedHttp = !httpsOnly && (loopback || emulatorHost) && url.protocol === "http:";
  if ((!permittedHttp && url.protocol !== "https:") || url.username || url.password || url.search ||
      url.hash || value !== value?.trim() || !value?.startsWith(url.protocol + "//")) {
    throw new Error(name + " must use HTTPS or an explicitly permitted local development HTTP origin.");
  }
  return url;
}
