import type { AuthClient } from "./AuthClient";

export function createMockClient(): AuthClient {
  return {
    user: null,
    async initialize() { return undefined; },
    async login(_destination, email) {
      const admin = email === "admin@example.test";
      if (!admin && email !== "learner@example.test") throw new Error("Unknown demo identity");
      this.user = { id: admin ? "demo-admin" : "demo-learner", roles: [admin ? "ADMIN" : "USER"] };
    },
    async register(destination, email) { await this.login(destination, email); },
    async logout() { await this.clear(); },
    async clear() { this.user = null; },
    async getAccessToken() { return this.user?.id ?? null; },
    async renew() { return this.getAccessToken(); },
  };
}
