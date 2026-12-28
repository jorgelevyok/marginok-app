import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { DEVELOPMENT_DATABASE_NAME, E2E_DATABASE_NAME } from "./env";

const backendDir = resolve(process.cwd(), "backend");
const rootDir = process.cwd();

export function ensurePostgresRunning(): void {
  const result = spawnSync(
    "docker",
    ["compose", "up", "-d", "--wait", "--wait-timeout", "60"],
    {
      cwd: rootDir,
      encoding: "utf8",
      shell: process.platform === "win32",
    },
  );

  if (result.status !== 0) {
    throw new Error(
      `No se pudo levantar PostgreSQL: ${result.stderr || result.stdout}`,
    );
  }
}

export function resetE2eDatabase(options: { emptyProducts?: boolean } = {}): void {
  const args = ["dist/database/prepare-e2e-database.js", "--reset"];

  if (options.emptyProducts) {
    args.push("--empty-products");
  }

  const result = spawnSync("node", args, {
    cwd: backendDir,
    env: {
      ...process.env,
      DATABASE_NAME: E2E_DATABASE_NAME,
    },
    encoding: "utf8",
  });

  if (result.status !== 0) {
    throw new Error(
      `No se pudo restablecer ${E2E_DATABASE_NAME}: ${result.stderr || result.stdout}`,
    );
  }
}

export function readDevelopmentDatabaseFingerprint(): string {
  const result = spawnSync(
    "docker",
    [
      "compose",
      "exec",
      "-T",
      "postgres",
      "psql",
      "-U",
      "marginok",
      "-d",
      DEVELOPMENT_DATABASE_NAME,
      "-tAc",
      "SELECT COUNT(*)::text || ':' || COALESCE(md5(string_agg(uuid::text || cost::text || sale_price::text || target_margin::text, ',' ORDER BY uuid)), 'empty') FROM products",
    ],
    {
      cwd: rootDir,
      encoding: "utf8",
      shell: process.platform === "win32",
    },
  );

  if (result.status !== 0) {
    throw new Error(
      `No se pudo leer la base de desarrollo: ${result.stderr || result.stdout}`,
    );
  }

  return result.stdout.trim();
}
