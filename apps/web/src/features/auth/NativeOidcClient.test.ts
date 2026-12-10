import { createHash, webcrypto } from "node:crypto";
import { exportJWK, generateKeyPair, SignJWT } from "jose";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createNativeOidcClient, NativeLoginCancelled } from "./NativeOidcClient";
import type { NativeOAuthBridge } from "./NativeOAuthPlatform";

const issuer = "https://identity.example.test/realms/skillcheck";
const redirect = "http://127.0.0.1:49160/oauth/callback";
const clientId = "skillcheck-windows";
const keyId = "synthetic-key";
let signingKey: CryptoKey;
let publicJwk: Awaited<ReturnType<typeof exportJWK>>;

beforeAll(async () => {
  const keys = await generateKeyPair("RS256");
  signingKey = keys.privateKey;
  publicJwk = { ...await exportJWK(keys.publicKey), kid: keyId, alg: "RS256", use: "sig" };
});

beforeEach(() => vi.stubGlobal("crypto", webcrypto));
afterEach(() => vi.useRealTimers());

function setup() {
  let request: URL;
  let nonceOverride: string | undefined;
  let endpointCalls: URLSearchParams[] = [];
  const bridge = {
    prepare: vi.fn(async () => ({ redirectUri: redirect })),
    authorize: vi.fn(async ({ url, state }) => {
      request = new URL(url);
      const result = new URL(redirect);
      result.search = new URLSearchParams({ state, code: "synthetic-code", iss: issuer }).toString();
      return { url: result.href };
    }),
    cancel: vi.fn(async () => {}),
    openLogout: vi.fn(async () => {}),
  } satisfies NativeOAuthBridge;

  const exchange = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input);
    if (url.endsWith("/certs")) return Response.json({ keys: [publicJwk] });
    expect(init).toMatchObject({ redirect: "error", credentials: "omit" });
    if (url.endsWith("/revoke")) return new Response(null, { status: 200 });
    const body = init?.body as URLSearchParams;
    endpointCalls = [...endpointCalls, body];
    if (body.get("grant_type") === "refresh_token") {
      return Response.json({ access_token: "refreshed", expires_in: 300, token_type: "Bearer" });
    }
    const nonce = nonceOverride ?? request.searchParams.get("nonce");
    const idToken = await new SignJWT({ nonce }).setProtectedHeader({ alg: "RS256", kid: keyId })
      .setIssuer(issuer).setAudience(clientId).setSubject("synthetic-learner")
      .setIssuedAt().setExpirationTime("5m").sign(signingKey);
    return Response.json({
      access_token: "initial", refresh_token: "synthetic-refresh", expires_in: 30,
      token_type: "Bearer", id_token: idToken,
    });
  });
  vi.stubGlobal("fetch", exchange);

  return {
    bridge, exchange, client: createNativeOidcClient(issuer, clientId, "windows", bridge),
    request: () => request, endpointCalls: () => endpointCalls,
    wrongNonce: () => { nonceOverride = "different-nonce"; },
  };
}

describe("native OAuth transaction", () => {
  it("starts externally with S256, state and nonce, then accepts one verified callback", async () => {
    const { bridge, client, request, endpointCalls } = setup();
    await client.login("/perfil");
    const params = request().searchParams;
    const form = endpointCalls()[0];
    expect(bridge.authorize).toHaveBeenCalledTimes(1);
    expect(params.get("response_type")).toBe("code");
    expect(params.get("redirect_uri")).toBe(redirect);
    expect(params.get("nonce")).toBeTruthy();
    expect(params.get("state")).toBeTruthy();
    expect(params.get("code_challenge_method")).toBe("S256");
    expect(params.get("code_challenge")).toBe(createHash("sha256")
      .update(form.get("code_verifier")!).digest("base64url"));
    expect(params.has("code_verifier")).toBe(false);
    expect(form.get("client_secret")).toBeNull();
    expect(client.user).toEqual({ id: "synthetic-learner", roles: [] });
    expect(await client.getAccessToken()).toBe("initial");
    expect(localStorage.length + sessionStorage.length).toBe(0);
  });

  it.each(["state", "iss", "duplicate", "base"])("rejects a bad %s before token exchange", async (problem) => {
    const { bridge, client, endpointCalls } = setup();
    bridge.authorize.mockImplementation(async ({ state }) => {
      const result = new URL(problem === "base" ? redirect.replace("49160", "49161") : redirect);
      result.search = new URLSearchParams({
        state: problem === "state" ? "wrong" : state, code: "code",
        iss: problem === "iss" ? "https://other.example.test" : issuer,
      }).toString();
      if (problem === "duplicate") result.searchParams.append("state", state);
      return { url: result.href };
    });
    await expect(client.login("/")).rejects.toThrow();
    expect(endpointCalls()).toHaveLength(0);
    expect(client.user).toBeNull();
  });

  it("rejects a callback replay even during a later login", async () => {
    const { bridge, client, endpointCalls } = setup();
    await client.login("/");
    const prior = await bridge.authorize.mock.results[0].value;
    bridge.authorize.mockResolvedValue(prior);
    await expect(client.login("/")).rejects.toThrow();
    expect(endpointCalls()).toHaveLength(1);
  });

  it("rejects a callback returned after the five minute deadline", async () => {
    const { bridge, client, endpointCalls } = setup();
    const original = bridge.authorize.getMockImplementation()!;
    bridge.authorize.mockImplementation(async (params) => {
      const callback = await original(params);
      vi.useFakeTimers();
      vi.setSystemTime(Date.now() + 300_001);
      return callback;
    });
    await expect(client.login("/")).rejects.toThrow(/expired/);
    expect(endpointCalls()).toHaveLength(0);
  });

  it("rejects a signed token with the wrong nonce", async () => {
    const { client, wrongNonce } = setup();
    wrongNonce();
    await expect(client.login("/")).rejects.toThrow();
    expect(await client.getAccessToken()).toBeNull();
  });

  it("cancels a pending callback and ignores its late response", async () => {
    const { bridge, client, endpointCalls } = setup();
    const original = bridge.authorize.getMockImplementation()!;
    let resume: () => void = () => {};
    bridge.authorize.mockImplementation((params) => new Promise((resolve) => {
      resume = () => void original(params).then(resolve);
    }));
    const login = client.login("/");
    const result = expect(login).rejects.toBeInstanceOf(NativeLoginCancelled);
    await vi.waitFor(() => expect(bridge.authorize).toHaveBeenCalled());
    await client.cancelLogin?.();
    resume();
    await result;
    expect(endpointCalls()).toHaveLength(0);
    expect(client.user).toBeNull();
  });

  it("renews an expired bearer and logs out without a token in the browser URL", async () => {
    const { bridge, client, endpointCalls } = setup();
    await client.login("/");
    vi.useFakeTimers();
    vi.setSystemTime(Date.now() + 31_000);
    expect(await client.getAccessToken()).toBeNull();
    expect(await client.renew()).toBe("refreshed");
    expect(endpointCalls()[1].get("refresh_token")).toBe("synthetic-refresh");
    await client.logout();
    expect(client.user).toBeNull();
    expect(await client.getAccessToken()).toBeNull();
    expect(bridge.openLogout).toHaveBeenCalledWith({
      url: issuer + "/protocol/openid-connect/logout?client_id=" + clientId,
    });
  });
});
