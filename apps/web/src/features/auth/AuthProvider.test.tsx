import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, waitFor } from "@testing-library/react";
import { HttpResponse, http } from "msw/http";
import { beforeEach, expect, it, vi } from "vitest";
import { apiFetch, configureSession } from "../../shared/api/http";
import { server } from "../../test/mocks/server";
import { AuthProvider } from "./AuthProvider";
import { createMockClient } from "./MockAuthClient";
import { useAuthStore } from "./authStore";
import type { AuthClient } from "./AuthClient";
import * as runtime from "./NativeOAuthPlatform";

const { oidc } = vi.hoisted(() => ({ oidc: vi.fn() }));
vi.mock("./OidcAuthClient", () => ({ createOidcClient: oidc }));

beforeEach(() => {
  useAuthStore.setState({ user: null, client: null, status: "initializing" });
  vi.stubEnv("VITE_AUTH_MODE", "oidc");
  vi.stubEnv("VITE_OIDC_AUTHORITY", "http://127.0.0.1:8180/realms/skillcheck");
  vi.stubEnv("VITE_OIDC_CLIENT_ID", "skillcheck-web");
});

async function startSession() {
  let token = "old-synthetic";
  const adapter: AuthClient = {
    user: null,
    initialize: async () => {
      adapter.user = { id: "synthetic-learner", roles: [] };
      return undefined;
    },
    login: async () => {},
    register: async () => {},
    logout: vi.fn(async () => { adapter.user = null; }),
    clear: vi.fn(async () => { adapter.user = null; }),
    getAccessToken: async () => token,
    renew: vi.fn(async () => { token = "new-synthetic"; return token; }),
  };
  oidc.mockReturnValue(adapter);
  server.use(http.get("*/api/v1/me", () => HttpResponse.json({ roles: ["USER"] })));
  const queries = new QueryClient();
  render(<QueryClientProvider client={queries}><AuthProvider><p>Session</p></AuthProvider></QueryClientProvider>);
  await waitFor(() => expect(useAuthStore.getState().status).toBe("authenticated"));
  return { adapter, queries };
}

it("initializes roles, renews concurrent unauthorized reads once and does not persist tokens", async () => {
  const { adapter } = await startSession();
  server.use(http.get("*/api/v1/private", ({ request }) =>
    request.headers.get("Authorization") === "Bearer new-synthetic" ?
      HttpResponse.json({ ok: true }) : HttpResponse.json({}, { status: 401 })));
  expect(useAuthStore.getState().user?.roles).toEqual(["USER"]);
  const results = await Promise.all([
    apiFetch("/private", { auth: true }),
    apiFetch("/private", { auth: true }),
  ]);
  expect(results).toEqual([{ ok: true }, { ok: true }]);
  expect(adapter.renew).toHaveBeenCalledTimes(1);
  expect(JSON.stringify(localStorage)).not.toContain("synthetic");
  expect(JSON.stringify(sessionStorage)).not.toContain("synthetic");
});

it("clears the failed session and its cache after renewal fails", async () => {
  const { adapter, queries } = await startSession();
  queries.setQueryData(["private"], { owned: true });
  vi.mocked(adapter.renew).mockResolvedValue(null);
  server.use(http.get("*/api/v1/private", () => HttpResponse.json({}, { status: 401 })));
  await expect(apiFetch("/private", { auth: true })).rejects.toThrow();
  expect(useAuthStore.getState().status).toBe("anonymous");
  expect(queries.getQueryData(["private"])).toBeUndefined();
  expect(adapter.clear).toHaveBeenCalled();
});

it("keeps a forbidden session and clears its cache on logout", async () => {
  const { adapter, queries } = await startSession();
  queries.setQueryData(["private"], { owned: true });
  server.use(http.get("*/api/v1/private", () => HttpResponse.json({}, { status: 403 })));
  await expect(apiFetch("/private", { auth: true })).rejects.toMatchObject({ status: 403 });
  expect(adapter.renew).not.toHaveBeenCalled();
  expect(useAuthStore.getState().status).toBe("authenticated");
  await act(() => useAuthStore.getState().signOut());
  expect(queries.getQueryData(["private"])).toBeUndefined();
  expect(useAuthStore.getState().user).toBeNull();
  expect(adapter.logout).toHaveBeenCalledTimes(1);
});

it("fails closed when a web build runs inside a native WebView", async () => {
  vi.spyOn(runtime, "runningNativePlatform").mockReturnValue("android");
  vi.stubEnv("VITE_CLIENT_PLATFORM", "web");
  const queries = new QueryClient();
  const existingCalls = oidc.mock.calls.length;
  render(<QueryClientProvider client={queries}><AuthProvider><p>Session</p></AuthProvider></QueryClientProvider>);
  await waitFor(() => expect(useAuthStore.getState().status).toBe("anonymous"));
  expect(useAuthStore.getState().client).toBeNull();
  expect(oidc.mock.calls).toHaveLength(existingCalls);
});

it("sends synthetic identities only to the explicit mock namespace", async () => {
  const mock = createMockClient();
  await mock.login("/", "admin@example.test");
  const signal = new AbortController().signal;
  configureSession({ token: () => mock.getAccessToken(), renew: () => mock.renew(), signal: () => signal, mock: true });
  server.use(
    http.get("*/mock-session/api/v1/me", ({ request }) =>
      HttpResponse.json({ mock: request.headers.get("Authorization") === "Bearer demo-admin" })),
    http.get("*/api/v1/me", () => HttpResponse.json({ mock: false })),
  );
  try {
    await expect(apiFetch("/me", { auth: true })).resolves.toEqual({ mock: true });
  } finally {
    configureSession();
  }
});
