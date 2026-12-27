import type { INestApplication } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import { DataSource } from 'typeorm';
import { App } from 'supertest/types.js';
import { AppModule } from '../../src/app.module.js';
import { configureApp } from '../../src/app.setup.js';
import { resetTestDatabase } from '../../src/database/prepare-test-database.js';
import { assertSafeTestDatabase } from '../../src/database/test-database.js';

export type TestApp = {
  app: INestApplication<App>;
  dataSource: DataSource;
};

export async function createTestApp(): Promise<TestApp> {
  assertSafeTestDatabase();

  const moduleFixture: TestingModule = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();

  const app = moduleFixture.createNestApplication();
  configureApp(app);
  await app.init();

  const dataSource = app.get(DataSource);
  assertSafeTestDatabase(
    String(dataSource.options.database ?? process.env.DATABASE_NAME),
  );

  return { app, dataSource };
}

export async function resetAndSeed(dataSource: DataSource): Promise<void> {
  await resetTestDatabase(dataSource);
}
