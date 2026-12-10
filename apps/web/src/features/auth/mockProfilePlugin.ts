import type { Plugin } from "vite";
import { mockProfile } from "./mockProfile";
import { preferencesSchema } from "./schemas";

export function mockProfilePlugin(): Plugin {
  const preferences = new Map<string, ReturnType<typeof preferencesSchema.parse>>();
  return {
    name: "skillcheck-mock-profile",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use("/mock-session/api/v1", (request, response) => {
        void (async () => {
          const profile = mockProfile(request.headers.authorization);
          if (!profile) {
            response.writeHead(401).end();
            return;
          }
          if (request.method === "PUT" && request.url === "/me/preferences") {
            let body = "";
            for await (const chunk of request) {
              body += String(chunk);
              if (body.length > 2_048) {
                response.writeHead(413).end();
                return;
              }
            }
            const parsed = preferencesSchema.safeParse(JSON.parse(body));
            if (!parsed.success) {
              response.writeHead(400).end();
              return;
            }
            preferences.set(profile.id, parsed.data);
          } else if (request.method !== "GET" || request.url !== "/me") {
            response.writeHead(404).end();
            return;
          }
          response.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-store" })
            .end(JSON.stringify({ ...profile, preferences: preferences.get(profile.id) ?? profile.preferences }));
        })().catch(() => response.writeHead(400).end());
      });
    },
  };
}
