import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const desktop = fileURLToPath(new URL(".", import.meta.url));
const web = fileURLToPath(new URL("../web/", import.meta.url));
const cli = join(desktop, "node_modules", "@tauri-apps", "cli", "tauri.js");
const configPath = join(desktop, "src-tauri", "tauri.conf.json");
const [command, ...args] = process.argv.slice(2);

function run(program, parameters, cwd) {
  const result = spawnSync(program, parameters, {
    cwd,
    stdio: "inherit",
  });
  if (result.error) throw result.error;
  return result.status ?? 1;
}

function buildClient() {
  if (!existsSync(join(web, "package.json"))) {
    if (process.env.SKILLCHECK_ENV && process.env.SKILLCHECK_ENV !== "DEV") {
      throw new Error("QA and PROD require the shared React application.");
    }
    console.log("SKIPPED: shared React application missing. Packaging development placeholder.");
    return run(process.execPath, [cli, command, ...args], desktop);
  }

  const environment = process.env.SKILLCHECK_ENV ?? "DEV";
  if (!["DEV", "QA", "PROD"].includes(environment)) {
    throw new Error("SKILLCHECK_ENV must be DEV, QA or PROD.");
  }
  const endpoint = new URL(process.env.VITE_API_BASE_URL ??
    (environment === "DEV" ? "http://127.0.0.1:8081" : ""));
  const localDev = environment === "DEV" &&
    ["127.0.0.1", "localhost", "[::1]"].includes(endpoint.hostname);
  const validHost = /^[a-z0-9.-]+$/i.test(endpoint.hostname) || endpoint.hostname === "[::1]";
  if (!validHost || (endpoint.protocol !== "https:" && !(localDev && endpoint.protocol === "http:")) ||
      endpoint.username || endpoint.password || endpoint.search || endpoint.hash ||
      endpoint.pathname !== "/") {
    throw new Error("VITE_API_BASE_URL must be an HTTPS ingress origin or a DEV loopback HTTP origin.");
  }
  process.env.VITE_API_BASE_URL = endpoint.origin;

  const pnpm = process.env.npm_execpath;
  if (!pnpm) throw new Error("Run this command through pnpm.");
  // pnpm sets npm_execpath to its executable or its JavaScript entry point.
  const [pnpmProgram, ...pnpmArgs] = /\.[cm]?js$/i.test(pnpm) ? [process.execPath, pnpm] : [pnpm];
  const buildStatus = run(pnpmProgram, [...pnpmArgs, "run", "build"], web);
  if (buildStatus !== 0) return buildStatus;
  if (!existsSync(join(web, "dist", "index.html"))) {
    throw new Error("The shared build must emit apps/web/dist/index.html.");
  }

  const base = JSON.parse(readFileSync(configPath, "utf8"));
  const csp = base.app.security.csp.replace("http://127.0.0.1:8081", endpoint.origin);
  const temporary = mkdtempSync(join(tmpdir(), "skillcheck-tauri-"));
  const overlay = join(temporary, "tauri.conf.json");
  try {
    writeFileSync(overlay, JSON.stringify({
      build: { frontendDist: "../../web/dist" },
      app: { security: { csp } },
    }));
    return run(process.execPath, [cli, command, "--config", overlay, ...args], desktop);
  } finally {
    rmSync(temporary, { recursive: true });
  }
}

try {
  process.exitCode = buildClient();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
