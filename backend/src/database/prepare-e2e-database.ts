import { DataSource } from 'typeorm';
import { loadEnvFile } from '../config/load-env.js';
import { Category } from '../modules/categories/category.entity.js';
import { Product } from '../modules/products/product.entity.js';
import { CreateProductsAndCategories1798311216942 } from './migrations/1798311216942-CreateProductsAndCategories.js';
import { E2E_PRODUCT_SEEDS } from './e2e-seed-data.js';
import {
  E2E_DATABASE_NAME,
  assertSafeE2eDatabase,
} from './e2e-database.js';
import { seedCatalog } from './seeds/seed-catalog.js';

function requiredEnv(name: string): string {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

function loadE2eEnvironment(): void {
  loadEnvFile('development');
  process.env.DATABASE_NAME = E2E_DATABASE_NAME;
  assertSafeE2eDatabase();
}

async function ensureE2eDatabaseExists(): Promise<void> {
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
      [E2E_DATABASE_NAME],
    );

    if (!result[0]?.exists) {
      await admin.query(`CREATE DATABASE ${E2E_DATABASE_NAME}`);
    }
  } finally {
    await admin.destroy();
  }
}

async function seedE2eExtras(dataSource: DataSource): Promise<void> {
  const categories = await dataSource.getRepository(Category).find();
  const categoryIdByUuid = new Map(
    categories.map((category) => [category.uuid, category.id]),
  );

  const productRows = E2E_PRODUCT_SEEDS.map((product) => {
    const categoryId = categoryIdByUuid.get(product.categoryUuid);

    if (categoryId === undefined) {
      throw new Error(
        `E2E seed category UUID not found for product ${product.sku}: ${product.categoryUuid}`,
      );
    }

    return {
      uuid: product.uuid,
      categoryId,
      name: product.name,
      sku: product.sku,
      cost: product.cost,
      salePrice: product.salePrice,
      targetMargin: product.targetMargin,
    };
  });

  await dataSource.getRepository(Product).upsert(productRows, {
    conflictPaths: ['uuid'],
  });
}

export async function resetE2eDatabase(
  dataSource: DataSource,
  options: { emptyProducts?: boolean } = {},
): Promise<void> {
  assertSafeE2eDatabase();

  const currentDatabase = await dataSource.query<
    Array<{ current_database: string }>
  >('SELECT current_database()');
  const databaseName = currentDatabase[0]?.current_database;
  assertSafeE2eDatabase(databaseName);

  await dataSource.query(
    'TRUNCATE TABLE products, categories RESTART IDENTITY CASCADE',
  );
  await seedCatalog(dataSource);

  if (!options.emptyProducts) {
    await seedE2eExtras(dataSource);
    return;
  }

  await dataSource.query('TRUNCATE TABLE products RESTART IDENTITY CASCADE');
}

function createE2eDataSource(): DataSource {
  return new DataSource({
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
}

export async function prepareE2eDatabase(
  options: { resetOnly?: boolean; emptyProducts?: boolean } = {},
): Promise<void> {
  loadE2eEnvironment();
  await ensureE2eDatabaseExists();

  const dataSource = createE2eDataSource();
  await dataSource.initialize();

  try {
    if (!options.resetOnly) {
      await dataSource.runMigrations();
    }

    await resetE2eDatabase(dataSource, {
      emptyProducts: options.emptyProducts,
    });
  } finally {
    await dataSource.destroy();
  }
}

const isDirectRun = process.argv[1]?.includes('prepare-e2e-database');

if (isDirectRun) {
  const resetOnly = process.argv.includes('--reset');
  const emptyProducts = process.argv.includes('--empty-products');

  await prepareE2eDatabase({ resetOnly, emptyProducts });
  console.log(
    emptyProducts
      ? `E2E database ${E2E_DATABASE_NAME} is ready without products.`
      : `E2E database ${E2E_DATABASE_NAME} is ready.`,
  );
}
