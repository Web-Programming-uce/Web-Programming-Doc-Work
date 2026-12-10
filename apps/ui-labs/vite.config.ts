import { themeInitScript } from "@skillcheck/ui/theme-init-script";
import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  build: { manifest: true },
  plugins: [{
    name: "skillcheck-theme",
    transformIndexHtml: {
      order: "pre",
      handler: () => [{ tag: "script", children: themeInitScript, injectTo: "head-prepend" }],
    },
  }],
});
