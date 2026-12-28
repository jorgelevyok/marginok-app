import { existsSync, readFileSync } from "node:fs";

export function loadBackendEnv(envPath) {
  if (!existsSync(envPath)) {
    throw new Error(
      `No existe ${envPath}. Copiá backend/.env.example a backend/.env.`,
    );
  }

  const env = { ...process.env };

  for (const line of readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();

    if (trimmed.length === 0 || trimmed.startsWith("#")) {
      continue;
    }

    const separator = trimmed.indexOf("=");

    if (separator === -1) {
      continue;
    }

    const key = trimmed.slice(0, separator);
    const value = trimmed.slice(separator + 1);

    if (env[key] === undefined) {
      env[key] = value;
    }
  }

  return env;
}
