import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { DataSource, type DataSourceOptions } from 'typeorm';
import { Category } from '../modules/categories/category.entity.js';
import { Product } from '../modules/products/product.entity.js';

const envPath = resolve(import.meta.dirname, '../../.env');

if (existsSync(envPath)) {
  process.loadEnvFile(envPath);
}

function requiredEnv(name: string): string {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

export function createDataSourceOptions(): DataSourceOptions {
  return {
    type: 'postgres',
    host: requiredEnv('DATABASE_HOST'),
    port: Number(process.env.DATABASE_PORT ?? 5434),
    username: requiredEnv('DATABASE_USER'),
    password: requiredEnv('DATABASE_PASSWORD'),
    database: requiredEnv('DATABASE_NAME'),
    synchronize: false,
    entities: [Category, Product],
    migrations: ['dist/database/migrations/*.js'],
  };
}

export default new DataSource(createDataSourceOptions());
