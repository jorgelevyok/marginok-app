import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { readDevelopmentDatabaseFingerprint } from "./helpers/database";

export default function globalTeardown(): void {
  const expected = readFileSync(
    resolve(process.cwd(), "test-results", "development-db-fingerprint.txt"),
    "utf8",
  ).trim();
  const actual = readDevelopmentDatabaseFingerprint();

  if (actual !== expected) {
    throw new Error(
      `Las pruebas E2E modificaron la base de desarrollo. Antes: ${expected}. Después: ${actual}.`,
    );
  }
}
