import { createRemoteJWKSet, customFetch, jwtVerify } from "jose";
import { InMemoryWebStorage, OidcClient, WebStorageStateStore } from "oidc-client-ts";
import { safeDestination, type AuthClient } from "./AuthClient";
import { isNativeRedirect, type NativeOAuthBridge, type NativePlatform } from "./NativeOAuthPlatform";

const callbackLifetimeMs = 5 * 60_000;
const tokenRequestTimeoutMs = 15_000;

interface Session {
  token: string;
  refreshToken: string | null;
  expiresAt: number;
  subject: string;
  nonce: string;
}

export class NativeLoginCancelled extends Error {
  constructor() {
    super("Native sign-in cancelled.");
    this.name = "NativeLoginCancelled";
  }
}

function requireCallback(callback: string, redirect: string, state: string, issuer: string) {
  const result = new URL(callback);
  const parameters = result.searchParams;
  const names = [...parameters.keys()];
  if (result.hash || callback.split("?", 1)[0] !== redirect
    || new Set(names).size !== names.length
    || ["access_token", "id_token", "refresh_token", "token_type"].some((name) => parameters.has(name))
    || parameters.get("state") !== state || parameters.get("iss") !== issuer
    || Boolean(parameters.get("code")) === Boolean(parameters.get("error"))) {
    throw new Error("Invalid native sign-in response.");
  }
  if (parameters.get("error") === "access_denied") throw new NativeLoginCancelled();
  if (parameters.has("error")) throw new Error("Native authorization failed.");
}

function awaitCallback(promise: Promise<{ url: string }>, signal: AbortSignal) {
  return new Promise<{ url: string }>((resolve, reject) => {
    const cancel = () => reject(new NativeLoginCancelled());
    signal.addEventListener("abort", cancel, { once: true });
    if (signal.aborted) cancel();
    void promise.then(resolve, reject).finally(() => signal.removeEventListener("abort", cancel));
  });
}

export function createNativeOidcClient(
  issuer: string,
  clientId: string,
  platform: NativePlatform,
  bridge: NativeOAuthBridge,
): AuthClient {
  const base = issuer + "/protocol/openid-connect";
  const tokenEndpoint = base + "/token";
  const logoutEndpoint = base + "/logout";
  const stateStore = new WebStorageStateStore({ store: new InMemoryWebStorage() });
  const resolveKeys = createRemoteJWKSet(new URL(base + "/certs"), {
    [customFetch]: (url, options) => fetch(url, { ...options, credentials: "omit", redirect: "error" }),
  });
  let session: Session | null = null;
  let pending: AbortController | null = null;

  async function sendForm(endpoint: string, form: URLSearchParams, signal?: AbortSignal) {
    const timeout = AbortSignal.timeout(tokenRequestTimeoutMs);
    const response = await fetch(endpoint, {
      method: "POST", credentials: "omit", redirect: "error", cache: "no-store",
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout, body: form,
      headers: { Accept: "application/json" },
    });
    if (!response.ok) throw new Error("Identity provider rejected the request.");
    return response;
  }

  async function readTokens(response: Response, nonce: string, previous?: Session): Promise<Session> {
    const tokens: Record<string, unknown> = await response.json();
    const { access_token, refresh_token, id_token, expires_in, token_type } = tokens;
    if (typeof access_token !== "string" || !access_token || typeof expires_in !== "number"
      || !Number.isFinite(expires_in) || expires_in <= 0
      || typeof token_type !== "string" || token_type.toLowerCase() !== "bearer"
      || (refresh_token !== undefined && (typeof refresh_token !== "string" || !refresh_token))) {
      throw new Error("Invalid token response.");
    }
    let subject = previous?.subject;
    if (!previous || id_token !== undefined) {
      if (typeof id_token !== "string") throw new Error("Missing ID token.");
      const { payload } = await jwtVerify(id_token, resolveKeys, {
        issuer, audience: clientId, algorithms: ["RS256"],
        requiredClaims: ["sub", "iat", "exp"], maxTokenAge: "5m",
      });
      if (!payload.sub || (subject && payload.sub !== subject)
        || ((!previous || payload.nonce !== undefined) && payload.nonce !== nonce)
        || ((Array.isArray(payload.aud) && payload.aud.length > 1) && payload.azp !== clientId)
        || (payload.azp !== undefined && payload.azp !== clientId)) {
        throw new Error("Invalid ID token claims.");
      }
      subject = payload.sub;
    }
    if (!subject) throw new Error("Missing account identity.");
    return {
      token: access_token, refreshToken: refresh_token ?? previous?.refreshToken ?? null,
      expiresAt: Date.now() + expires_in * 1000, subject, nonce,
    };
  }

  async function start(destination: string, registration: boolean) {
    if (pending) throw new Error("A native sign-in is already active.");
    const attempt = new AbortController();
    pending = attempt;
    const deadline = Date.now() + callbackLifetimeMs;
    let stateId: string | undefined;
    try {
      const { redirectUri } = await bridge.prepare();
      if (!isNativeRedirect(platform, redirectUri)) throw new Error("Invalid native redirect.");
      attempt.signal.throwIfAborted();

      const nonce = crypto.randomUUID();
      const protocol = new OidcClient({
        authority: issuer, client_id: clientId, redirect_uri: redirectUri, response_type: "code",
        scope: "openid profile email", stateStore, disablePKCE: false,
        metadata: { issuer, authorization_endpoint: base + "/auth", token_endpoint: tokenEndpoint },
      });
      const request = await protocol.createSigninRequest({
        redirect_uri: redirectUri, state: safeDestination(destination), nonce,
        ...(registration ? { prompt: "create" } : {}),
      });
      stateId = request.state.id;
      attempt.signal.throwIfAborted();
      const callback = await awaitCallback(bridge.authorize({ url: request.url, state: stateId }), attempt.signal);
      attempt.signal.throwIfAborted();
      if (Date.now() >= deadline) throw new Error("Native sign-in expired.");
      requireCallback(callback.url, redirectUri, stateId, issuer);
      const { response, state } = await protocol.readSigninResponseState(callback.url, true);
      if (!response.code || !state.code_verifier || state.redirect_uri !== redirectUri) {
        throw new Error("Missing authorization code or verifier.");
      }
      const exchanged = await sendForm(tokenEndpoint, new URLSearchParams({
        grant_type: "authorization_code", client_id: clientId, redirect_uri: redirectUri,
        code: response.code, code_verifier: state.code_verifier,
      }), attempt.signal);
      const next = await readTokens(exchanged, nonce);
      attempt.signal.throwIfAborted();
      session = next;
      adapter.user = { id: next.subject, roles: [] };
    } finally {
      if (stateId) await stateStore.remove(stateId);
      await bridge.cancel().catch(() => {});
      pending = null;
    }
  }

  const adapter: AuthClient = {
    user: null,
    async initialize() { return undefined; },
    login: (destination) => start(destination, false),
    register: (destination) => start(destination, true),
    async cancelLogin() {
      if (!pending) return;
      pending.abort(new NativeLoginCancelled());
      await bridge.cancel().catch(() => {});
    },
    async clear() {
      session = null;
      adapter.user = null;
      await adapter.cancelLogin?.();
    },
    async logout() {
      const refreshToken = session?.refreshToken;
      await adapter.clear();
      if (refreshToken) {
        await sendForm(base + "/revoke", new URLSearchParams({
          client_id: clientId, token: refreshToken, token_type_hint: "refresh_token",
        }), AbortSignal.timeout(5_000)).catch(() => {});
      }
      const url = new URL(logoutEndpoint);
      url.searchParams.set("client_id", clientId);
      await bridge.openLogout({ url: url.href });
    },
    async getAccessToken() {
      return session && session.expiresAt > Date.now() ? session.token : null;
    },
    async renew() {
      const previous = session;
      if (!previous?.refreshToken) return null;
      const refreshed = await sendForm(tokenEndpoint, new URLSearchParams({
        grant_type: "refresh_token", client_id: clientId, refresh_token: previous.refreshToken,
      }));
      const next = await readTokens(refreshed, previous.nonce, previous);
      if (session !== previous) return null;
      session = next;
      return next.token;
    },
  };
  return adapter;
}
