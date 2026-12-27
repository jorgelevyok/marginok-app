import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import type { DataSource } from 'typeorm';
import { PRODUCT_SEEDS } from '../src/database/seeds/catalog.seed-data.js';
import { Product } from '../src/modules/products/product.entity.js';
import { createTestApp, resetAndSeed } from './helpers/create-test-app.js';

const PLAYADITO_UUID = PRODUCT_SEEDS[0]?.uuid ?? '';

describe('Controlled demo search delays (integration)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;
  const originalFlag = process.env.ENABLE_DEMO_SEARCH_DELAYS;
  const originalNodeEnv = process.env.NODE_ENV;

  beforeAll(async () => {
    ({ app, dataSource } = await createTestApp());
  });

  beforeEach(async () => {
    process.env.ENABLE_DEMO_SEARCH_DELAYS = 'false';
    process.env.NODE_ENV = 'test';
    await resetAndSeed(dataSource);
  });

  afterAll(async () => {
    process.env.ENABLE_DEMO_SEARCH_DELAYS = originalFlag;
    process.env.NODE_ENV = originalNodeEnv;
    await app.close();
  });

  async function readStoredProduct() {
    return dataSource.getRepository(Product).findOne({
      where: { uuid: PLAYADITO_UUID },
    });
  }

  it('does not delay a normal search when the mechanism is disabled', async () => {
    const started = Date.now();
    const response = await request(app.getHttpServer())
      .get('/products')
      .query({ search: 'yerba', page: 1, limit: 10 })
      .expect(200);

    expect(Date.now() - started).toBeLessThan(1000);
    expect(response.body.data[0]?.name).toContain('Yerba mate Playadito');
  });

  it('delays documented searches without modifying PostgreSQL', async () => {
    process.env.ENABLE_DEMO_SEARCH_DELAYS = 'true';
    const before = await readStoredProduct();
    const started = Date.now();

    const response = await request(app.getHttpServer())
      .get('/products')
      .query({ search: 'yerba', page: 1, limit: 10 })
      .expect(200);

    expect(Date.now() - started).toBeGreaterThanOrEqual(2400);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.meta.total).toBe(1);

    const stored = await readStoredProduct();
    expect(stored?.salePrice).toBe(before?.salePrice);
    expect(stored?.name).toBe(before?.name);
  });

  it('does not delay undocumented searches when the mechanism is enabled', async () => {
    process.env.ENABLE_DEMO_SEARCH_DELAYS = 'true';
    const started = Date.now();

    await request(app.getHttpServer())
      .get('/products')
      .query({ search: 'leche', page: 1, limit: 10 })
      .expect(200);

    expect(Date.now() - started).toBeLessThan(1000);
  });

  it('does not activate in production even if the flag is true', async () => {
    process.env.ENABLE_DEMO_SEARCH_DELAYS = 'true';
    process.env.NODE_ENV = 'production';
    const started = Date.now();

    await request(app.getHttpServer())
      .get('/products')
      .query({ search: 'yerba', page: 1, limit: 10 })
      .expect(200);

    expect(Date.now() - started).toBeLessThan(1000);
  });
});
