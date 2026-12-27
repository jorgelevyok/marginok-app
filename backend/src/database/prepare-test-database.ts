import { existsSync, copyFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { DataSource } from 'typeorm';
import { loadEnvFile } from '../config/load-env.js';
import { Category } from '../modules/categories/category.entity.js';
import { Product } from '../modules/products/product.entity.js';
import { CreateProductsAndCategories1798311216942 } from './migrations/1798311216942-CreateProductsAndCategories.js';
import { seedCatalog } from './seeds/seed-catalog.js';
import {
  TEST_DATABASE_NAME,
  assertSafeTestDatabase,
} from './test-database.js';

function requiredEnv(name: string): string {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

function ensureTestEnvFile(): void {
  const testEnvPath = resolve(process.cwd(), '.env.test');
  const examplePath = resolve(process.cwd(), '.env.test.example');

  if (!existsSync(testEnvPath)) {
    if (!existsSync(examplePath)) {
      throw new Error(
        'No existe backend/.env.test ni backend/.env.test.example.',
      );
    }

    copyFileSync(examplePath, testEnvPath);
  }
}

async function ensureTestDatabaseExists(): Promise<void> {
  const admin = new DataSource({
    type: 'postgres',
    host: requiredEnv('DATABASE_HOST'),
    port: Number(process.env.DATABASE_PORT ?? 5434),
    username: requiredEnv('DATABASE_USER'),
    password: requiredEnv('DATABASE_PASSWORD'),
    database: 'postgres',
    synchronize: false,
  });

  await admin.initialize();

  try {
    const result = await admin.query<Array<{ exists: boolean }>>(
      'SELECT EXISTS(SELECT 1 FROM pg_database WHERE datname = $1) AS exists',
      [TEST_DATABASE_NAME],
    );

    if (!result[0]?.exists) {
      await admin.query(`CREATE DATABASE ${TEST_DATABASE_NAME}`);
    }
  } finally {
    await admin.destroy();
  }
}

export async function resetTestDatabase(dataSource: DataSource): Promise<void> {
  assertSafeTestDatabase();

  const currentDatabase = await dataSource.query<Array<{ current_database: string }>>(
    'SELECT current_database()',
  );
  const databaseName = currentDatabase[0]?.current_database;
  assertSafeTestDatabase(databaseName);

  await dataSource.query(
    'TRUNCATE TABLE products, categories RESTART IDENTITY CASCADE',
  );
  await seedCatalog(dataSource);
}

export async function prepareTestDatabase(): Promise<void> {
  process.env.NODE_ENV = 'test';
  ensureTestEnvFile();
  loadEnvFile('test');
  assertSafeTestDatabase();

  await ensureTestDatabaseExists();

  const dataSource = new DataSource({
    type: 'postgres',
    host: requiredEnv('DATABASE_HOST'),
    port: Number(process.env.DATABASE_PORT ?? 5434),
    username: requiredEnv('DATABASE_USER'),
    password: requiredEnv('DATABASE_PASSWORD'),
    database: requiredEnv('DATABASE_NAME'),
    synchronize: false,
    entities: [Category, Product],
    migrations: [CreateProductsAndCategories1798311216942],
  });

  await dataSource.initialize();

  try {
    await dataSource.runMigrations();
    await resetTestDatabase(dataSource);
  } finally {
    await dataSource.destroy();
  }
}

const isDirectRun = process.argv[1]?.includes('prepare-test-database');

if (isDirectRun) {
  await prepareTestDatabase();
  console.log(`Test database ${TEST_DATABASE_NAME} is ready.`);
}
