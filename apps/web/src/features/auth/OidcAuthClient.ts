import { InMemoryWebStorage, UserManager, WebStorageStateStore } from "oidc-client-ts";
import { safeDestination, type AuthClient } from "./AuthClient";

export function createOidcClient(authority: string, clientId: string): AuthClient {
  const redirect = new URL(location.pathname, location.href).href;
  const manager = new UserManager({
    authority,
    client_id: clientId,
    redirect_uri: redirect,
    post_logout_redirect_uri: redirect,
    response_type: "code",
    disablePKCE: false,
    requestTimeoutInSeconds: 15,
    scope: "openid profile email",
    automaticSilentRenew: false,
    monitorSession: false,
    userStore: new WebStorageStateStore({ store: new InMemoryWebStorage() }),
    stateStore: new WebStorageStateStore({ store: sessionStorage }),
  });

  return {
    user: null,
    async initialize() {
      const search = new URLSearchParams(location.search);
      if (!search.has("state") || (!search.has("code") && !search.has("error"))) return;
      const callback = location.href;
      history.replaceState(history.state, "", location.pathname + location.hash);
      const user = await manager.signinRedirectCallback(callback);
      const profile = user.profile;
      this.user = { id: profile.sub, roles: [] };
      return safeDestination(user.state);
    },
    login(destination) {
      return manager.signinRedirect({ state: safeDestination(destination) });
    },
    register(destination) {
      return manager.signinRedirect({
        state: safeDestination(destination),
        prompt: "create",
      });
    },
    async clear() {
      this.user = null;
      await manager.removeUser();
    },
    async logout() {
      const idToken = (await manager.getUser())?.id_token;
      this.user = null;
      try {
        await manager.signoutRedirect({ id_token_hint: idToken, extraQueryParams: { client_id: clientId } });
      } finally {
        await manager.removeUser();
      }
    },
    async getAccessToken() {
      const user = await manager.getUser();
      return user && !user.expired ? user.access_token : null;
    },
    async renew() {
      const user = await manager.getUser();
      if (!user?.refresh_token) return null;
      const refreshed = await manager.signinSilent();
      return refreshed && !refreshed.expired ? refreshed.access_token : null;
    },
  };
}
