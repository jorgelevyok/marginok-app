import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  ensurePostgresRunning,
  readDevelopmentDatabaseFingerprint,
} from "./helpers/database";

export default function globalSetup(): void {
  ensurePostgresRunning();
  const fingerprint = readDevelopmentDatabaseFingerprint();
  const outputDir = resolve(process.cwd(), "test-results");
  mkdirSync(outputDir, { recursive: true });
  writeFileSync(
    resolve(outputDir, "development-db-fingerprint.txt"),
    fingerprint,
    "utf8",
  );
}
