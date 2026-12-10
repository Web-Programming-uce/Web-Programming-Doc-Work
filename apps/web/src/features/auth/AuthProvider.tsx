import { useEffect, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { createOidcClient } from "./OidcAuthClient";
import { createMockClient } from "./MockAuthClient";
import { createNativeOidcClient } from "./NativeOidcClient";
import { nativeOAuthBridge, runningNativePlatform } from "./NativeOAuthPlatform";
import type { AuthClient } from "./AuthClient";
import { useAuthStore } from "./authStore";
import { apiFetch, configureSession } from "../../shared/api/http";

function configuredClient(): AuthClient | null {
  const native = runningNativePlatform();
  if (mockAuth && !native) return createMockClient();
  const { VITE_AUTH_MODE: mode, VITE_OIDC_AUTHORITY: authority, VITE_OIDC_CLIENT_ID: clientId,
    VITE_CLIENT_PLATFORM: platform } = import.meta.env;
  if (mode !== "oidc" || !authority || !clientId) return null;
  if (platform === "android" || platform === "windows") {
    const bridge = nativeOAuthBridge(platform);
    return bridge ? createNativeOidcClient(authority, clientId, platform, bridge) : null;
  }
  return native ? null : createOidcClient(authority, clientId);
}

export const mockAuth = import.meta.env.DEV && import.meta.env.VITE_AUTH_MODE === "mock";

export function AuthProvider({ children }: { children: ReactNode }) {
  const queries = useQueryClient();

  useEffect(() => {
    let active = true;
    const client = configuredClient();
    let session = new AbortController();
    let renewal: Promise<string | null> | undefined;

    function clearSession() {
      session.abort();
      session = new AbortController();
      useAuthStore.setState({ user: null, status: "anonymous" });
      void queries.cancelQueries();
      queries.clear();
    }

    async function renew() {
      if (!client || !useAuthStore.getState().user) return null;
      const currentSession = session;
      renewal ??= client.renew().catch(() => null).then(async (token) => {
        if (currentSession.signal.aborted) return null;
        if (!token) {
          clearSession();
          await client.clear();
        }
        return token;
      }).finally(() => { renewal = undefined; });
      return renewal;
    }

    configureSession(client ? {
      token: async () => (await client.getAccessToken()) ?? renew(),
      renew,
      signal: () => session.signal,
      mock: mockAuth,
    } : undefined);

    async function completeSignIn() {
      const identity = client?.user;
      if (!client || !identity || !active) return false;
      clearSession();
      const currentSession = session;
      try {
        if (!mockAuth) {
          const profile = await apiFetch<{ roles: string[] }>("/me", { auth: true, signal: currentSession.signal });
          if (!active || currentSession.signal.aborted || client.user !== identity) return false;
          client.user = { ...identity, roles: profile.roles };
        }
        useAuthStore.setState({ user: client.user, status: "authenticated" });
        return true;
      } catch {
        if (active && !currentSession.signal.aborted && client.user === identity) await client.clear();
        throw new Error("Unable to finish sign-in.");
      }
    }

    useAuthStore.setState({
      client,
      completeSignIn,
      signOut: async () => {
        clearSession();
        await renewal;
        try {
          await client?.logout();
        } catch {
          await client?.clear();
        }
      },
    });
    if (client) {
      void Promise.resolve().then(() => active ? client.initialize() : undefined).then(async (destination) => {
        if (!active) return;
        if (await completeSignIn()) {
          if (active && destination) location.hash = destination;
        } else if (active && useAuthStore.getState().status === "initializing") {
          useAuthStore.setState({ status: "anonymous" });
        }
      }).catch(async () => {
        if (active) {
          clearSession();
          await client.clear();
        }
      });
    } else {
      useAuthStore.setState({ status: "anonymous" });
    }
    return () => {
      active = false;
      session.abort();
      configureSession(undefined);
      void client?.cancelLogin?.();
    };
  }, [queries]);

  return children;
}
