export const TEST_DATABASE_NAME = 'marginok_test';
export const DEVELOPMENT_DATABASE_NAME = 'marginok';

export function assertSafeTestDatabase(
  databaseName: string | undefined = process.env.DATABASE_NAME,
  nodeEnv: string | undefined = process.env.NODE_ENV,
): asserts databaseName is string {
  if (nodeEnv !== 'test') {
    throw new Error(
      'Las pruebas de integración solo pueden ejecutarse con NODE_ENV=test.',
    );
  }

  if (!databaseName) {
    throw new Error(
      'Falta DATABASE_NAME. Las pruebas de integración requieren la base marginok_test.',
    );
  }

  if (
    databaseName === DEVELOPMENT_DATABASE_NAME ||
    databaseName === 'postgres' ||
    !databaseName.endsWith('_test')
  ) {
    throw new Error(
      `Las pruebas de integración no pueden usar la base "${databaseName}". Configure DATABASE_NAME=${TEST_DATABASE_NAME}.`,
    );
  }

  if (databaseName !== TEST_DATABASE_NAME) {
    throw new Error(
      `Las pruebas de integración solo pueden usar ${TEST_DATABASE_NAME}. Recibido: ${databaseName}.`,
    );
  }
}
