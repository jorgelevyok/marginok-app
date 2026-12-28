import { copyFileSync, existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const npmCommand = process.platform === "win32" ? "npm.cmd" : "npm";

function run(command, args) {
  const result = spawnSync(command, args, {
    cwd: rootDir,
    stdio: "inherit",
    shell: process.platform === "win32",
  });

  if (result.error) {
    console.error(result.error.message);
    process.exit(1);
  }

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

function copyEnvIfMissing(examplePath, targetPath) {
  const example = resolve(rootDir, examplePath);
  const target = resolve(rootDir, targetPath);

  if (existsSync(target)) {
    return;
  }

  if (!existsSync(example)) {
    throw new Error(`No se encontró ${examplePath}.`);
  }

  copyFileSync(example, target);
  console.log(`Se creó ${targetPath} a partir de ${examplePath}.`);
}

if (!existsSync(resolve(rootDir, "node_modules"))) {
  console.log("Instalando dependencias...");
  run(npmCommand, ["install"]);
}

copyEnvIfMissing(".env.example", ".env");
copyEnvIfMissing("backend/.env.example", "backend/.env");
copyEnvIfMissing("frontend/.env.example", "frontend/.env");

console.log("Levantando PostgreSQL...");
run("docker", ["compose", "up", "-d", "--wait", "--wait-timeout", "60"]);

console.log("Compilando el paquete compartido...");
run(npmCommand, ["run", "build", "-w", "@marginok/shared"]);

console.log("Ejecutando migraciones...");
run(npmCommand, ["run", "migration:run"]);

console.log("Cargando datos iniciales si faltan...");
run(npmCommand, ["run", "db:seed"]);
