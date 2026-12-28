import { spawn, spawnSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadBackendEnv } from "./load-backend-env.mjs";

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const backendDir = resolve(rootDir, "backend");
const env = loadBackendEnv(resolve(backendDir, ".env"));

env.DATABASE_NAME = "marginok_e2e";
env.PORT = "3001";
env.CORS_ORIGIN = "http://localhost:5174";
env.ENABLE_DEMO_FAILURES = "true";
env.ENABLE_DEMO_SEARCH_DELAYS = "true";
delete env.NODE_ENV;

if (env.DATABASE_NAME !== "marginok_e2e") {
  throw new Error("El backend E2E solo puede usar marginok_e2e.");
}

function run(command, args, cwd) {
  const result = spawnSync(command, args, {
    cwd,
    env,
    stdio: "inherit",
    shell: process.platform === "win32",
  });

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

run("docker", ["compose", "up", "-d", "--wait", "--wait-timeout", "60"], rootDir);
run("npm", ["run", "build", "-w", "@marginok/shared"], rootDir);
run("npm", ["run", "build", "-w", "backend"], rootDir);
run("node", ["dist/database/prepare-e2e-database.js"], backendDir);

const child = spawn("node", ["dist/main.js"], {
  cwd: backendDir,
  env,
  stdio: "inherit",
});

function shutdown() {
  if (!child.killed) {
    child.kill();
  }
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
child.on("exit", (code) => {
  process.exit(code ?? 1);
});
