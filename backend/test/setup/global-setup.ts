import { prepareTestDatabase } from '../../src/database/prepare-test-database.js';

export default async function globalSetup(): Promise<void> {
  await prepareTestDatabase();
}
