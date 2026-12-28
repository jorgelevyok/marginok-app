import { spawn, spawnSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const frontendDir = resolve(rootDir, "frontend");
const env = { ...process.env };

env.VITE_API_URL = "http://localhost:3001";
env.VITE_ENABLE_DEMO_FAILURES = "true";
env.VITE_ENABLE_DEMO_SEARCH_DELAYS = "true";

const build = spawnSync("npm", ["run", "build", "-w", "@marginok/shared"], {
  cwd: rootDir,
  env,
  stdio: "inherit",
  shell: process.platform === "win32",
});

if (build.status !== 0) {
  process.exit(build.status ?? 1);
}

const child = spawn(
  "npx",
  ["vite", "--port", "5174", "--strictPort", "--host", "localhost", "--bypass-lock"],
  {
    cwd: frontendDir,
    env,
    stdio: "inherit",
    shell: process.platform === "win32",
  },
);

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
