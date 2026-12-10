import { themeInitScript } from "@skillcheck/ui/theme-init-script";
import type { Plugin } from "vite";

const fileName = "theme-init.js";

export function themeStartup(): Plugin {
  return {
    name: "skillcheck-theme-startup",
    configureServer(server) {
      server.middlewares.use("/" + fileName, (_request, response) => {
        response.writeHead(200, { "Content-Type": "text/javascript; charset=utf-8", "Cache-Control": "no-cache" });
        response.end(themeInitScript);
      });
    },
    generateBundle() {
      this.emitFile({ type: "asset", fileName, source: themeInitScript });
    },
    transformIndexHtml: {
      order: "post",
      handler: () => [{ tag: "script", attrs: { src: "./" + fileName }, injectTo: "head-prepend" }],
    },
  };
}
