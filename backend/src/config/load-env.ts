import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

export function resolveEnvFileName(
  nodeEnv: string | undefined = process.env.NODE_ENV,
): '.env' | '.env.test' {
  return nodeEnv === 'test' ? '.env.test' : '.env';
}

export function loadEnvFile(
  nodeEnv: string | undefined = process.env.NODE_ENV,
): void {
  const envPath = resolve(process.cwd(), resolveEnvFileName(nodeEnv));

  if (existsSync(envPath)) {
    process.loadEnvFile(envPath);
  }
}
