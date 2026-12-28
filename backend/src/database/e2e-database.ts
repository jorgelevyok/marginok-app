export const E2E_DATABASE_NAME = 'marginok_e2e';
export const DEVELOPMENT_DATABASE_NAME = 'marginok';
export const INTEGRATION_DATABASE_NAME = 'marginok_test';

const FORBIDDEN_DATABASE_NAMES = new Set([
  DEVELOPMENT_DATABASE_NAME,
  INTEGRATION_DATABASE_NAME,
  'postgres',
]);

export function assertSafeE2eDatabase(
  databaseName: string | undefined = process.env.DATABASE_NAME,
  nodeEnv: string | undefined = process.env.NODE_ENV,
): asserts databaseName is string {
  if (nodeEnv === 'production') {
    throw new Error(
      'Las pruebas E2E no pueden ejecutarse con NODE_ENV=production.',
    );
  }

  if (!databaseName) {
    throw new Error(
      'Falta DATABASE_NAME. Las pruebas E2E requieren la base marginok_e2e.',
    );
  }

  if (FORBIDDEN_DATABASE_NAMES.has(databaseName)) {
    throw new Error(
      `Las pruebas E2E no pueden usar la base "${databaseName}". Configure DATABASE_NAME=${E2E_DATABASE_NAME}.`,
    );
  }

  if (databaseName !== E2E_DATABASE_NAME) {
    throw new Error(
      `Las pruebas E2E solo pueden usar ${E2E_DATABASE_NAME}. Recibido: ${databaseName}.`,
    );
  }
}
