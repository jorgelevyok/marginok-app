import { loadEnvFile } from '../../src/config/load-env.js';
import { assertSafeTestDatabase } from '../../src/database/test-database.js';

process.env.NODE_ENV = 'test';
loadEnvFile('test');
assertSafeTestDatabase();
