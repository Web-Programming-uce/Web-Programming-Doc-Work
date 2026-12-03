import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { delimiter, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const gatewayUrl = "http://127.0.0.1:8081";
const webUrl = "http://127.0.0.1:8080";
const composeArgs = ["-p", "skillcheck-dev", "-f", "infra/compose.yaml"];
const composeEnv = {
  ...process.env,
  DEV_BIND_ADDRESS: "127.0.0.1",
  GATEWAY_PORT: "8081",
  WEB_PORT: "8080",
  CORE_IMAGE: "skillcheck-core:dev",
  GATEWAY_IMAGE: "skillcheck-gateway:dev",
  WEB_IMAGE: "skillcheck-web:dev",
};
const webAvailable = ["apps/web/package.json", "apps/web/Dockerfile"]
  .every((file) => existsSync(join(root, file)));

function findDocker() {
  const roots = process.platform === "win32"
    ? [
        [process.env.ProgramFiles, "Docker", "Docker"],
        [process.env.LOCALAPPDATA, "Programs", "DockerDesktop"],
      ].filter(([base]) => base).map((parts) => join(...parts, "resources"))
    : [];
  const bundledDocker = roots.map((path) => join(path, "bin", "docker.exe")).find(existsSync);
  const bundledCompose = roots.map((path) => join(path, "cli-plugins", "docker-compose.exe")).find(existsSync);
  const pathKey = Object.keys(process.env).find((key) => key.toLowerCase() === "path") ?? "PATH";
  const env = {
    ...composeEnv,
    [pathKey]: [...roots.map((path) => join(path, "bin")), process.env[pathKey]].filter(Boolean).join(delimiter),
  };
  const probe = (program, args) => spawnSync(program, args, {
    env, encoding: "utf8", timeout: 10000, windowsHide: true,
  });

  const engine = bundledDocker ?? "docker";
  if (probe(engine, ["--version"]).status !== 0) {
    throw new Error("Docker CLI unavailable. Install Docker with the Compose v2 plugin.");
  }
  if (probe(engine, ["compose", "version"]).status === 0) {
    return { engine, compose: engine, prefix: ["compose"], env };
  }
  if (bundledCompose && probe(bundledCompose, ["version"]).status === 0) {
    return { engine, compose: bundledCompose, prefix: [], env };
  }
  throw new Error("Docker Compose v2 unavailable. Install the Compose plugin or use Docker Desktop with bundled Compose.");
}

function findPython() {
  const candidates = [["python3"], ["python"]];
  if (process.platform === "win32") candidates.unshift(["py", "-3"]);
  if (process.env.SKILLCHECK_PYTHON) candidates.unshift([process.env.SKILLCHECK_PYTHON]);

  for (const [program, ...args] of candidates) {
    const probe = spawnSync(program, [...args, "-c", "import sys; sys.exit(sys.version_info < (3, 10))"], {
      encoding: "utf8",
      timeout: 5000,
      windowsHide: true,
    });
    if (probe.status === 0) return [program, args];
  }
  throw new Error("Python 3.10+ is required for the gateway smoke. Set SKILLCHECK_PYTHON to an installed Python executable if needed.");
}

function run(program, args, description, { capture = false, env = process.env, timeout } = {}) {
  const result = spawnSync(program, args, {
    cwd: root,
    env,
    encoding: "utf8",
    stdio: capture ? ["ignore", "pipe", "pipe"] : "inherit",
    windowsHide: true,
    timeout,
  });
  if (result.error) throw new Error(`${description}: ${result.error.message}`);
  if (result.status !== 0) {
    const details = result.stderr?.trim();
    const reason = result.signal ? `signal ${result.signal}` : `exit ${result.status}`;
    throw new Error(`${description} (${reason})${details ? `: ${details}` : ""}`);
  }
  return result.stdout?.trim();
}

function smoke(python, url) {
  const [program, args] = python;
  run(program, [
    ...args, "tests/smoke/smoke_gateway.py", "--base-url", url,
    "--attempts", "10", "--expected-catalog-size", "3", "--wait", "30",
  ], `Gateway contract smoke via ${url} failed`);
}

async function check(python, web) {
  smoke(python, gatewayUrl);
  console.log(`Gateway: ${gatewayUrl}/api/v1/challenges`);
  if (!web) return;

  const response = await fetch(webUrl, { signal: AbortSignal.timeout(10000), redirect: "error" });
  const html = response.headers.get("content-type")?.includes("text/html");
  await response.body?.cancel();
  if (!response.ok || !html) {
    throw new Error(`Web ingress failed: expected HTML from ${webUrl}, got HTTP ${response.status}.`);
  }
  smoke(python, webUrl);
  console.log(`Web: ${webUrl}`);
}

async function main(command) {
  const commands = ["start", "backend", "check", "status", "logs", "stop"];
  if (!commands.includes(command)) {
    console.log(`Usage: node scripts/demo.mjs <${commands.join("|")}>`);
    if (command && command !== "--help") process.exitCode = 1;
    return;
  }

  const docker = findDocker();
  const compose = (args, options) =>
    run(docker.compose, [...docker.prefix, ...composeArgs, ...args], `Docker Compose ${args[0]} failed`, {
      ...options,
      env: docker.env,
    });

  run(docker.engine, ["info", "--format", "{{.ServerVersion}}"], "Docker daemon unavailable. Start your local Docker Engine and retry", {
    capture: true, timeout: 15000, env: docker.env,
  });

  switch (command) {
    case "start":
    case "backend": {
      compose(["config", "--quiet"]);
      const python = findPython();
      const web = command === "start" && webAvailable;
      if (!web) {
        const reason = command === "backend" ? "requested" : "shared React package or Dockerfile missing";
        console.log(`Backend-only mode (${reason}).`);
      }
      compose(["build", "core-a", "gateway", ...(web ? ["web"] : [])]);
      compose(["up", "-d", "--no-build", "--wait", "--wait-timeout", "150", ...(web ? ["web"] : ["gateway"])]);
      await check(python, web);
      break;
    }
    case "check": {
      const web = webAvailable && compose(["ps", "--status", "running", "--services", "web"], { capture: true }) === "web";
      if (!web) console.log("Backend-only check. Web is missing or stopped.");
      await check(findPython(), web);
      break;
    }
    case "status":
      compose(["ps", "-a"]);
      break;
    case "logs":
      compose(["logs", "--tail", "150"]);
      break;
    case "stop":
      compose(["stop"]);
      console.log("SkillCheck stopped. PostgreSQL volumes preserved.");
      break;
  }
}

main(process.argv[2]).catch((error) => {
  console.error(`SkillCheck demo: ${error.message}`);
  process.exitCode = 1;
});
