import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import type { DataSource } from 'typeorm';
import { PRODUCT_SEEDS } from '../src/database/seeds/catalog.seed-data.js';
import { expectProductContract } from './helpers/api-contract.js';
import { createTestApp, resetAndSeed } from './helpers/create-test-app.js';

describe('Dashboard (integration)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;

  beforeAll(async () => {
    ({ app, dataSource } = await createTestApp());
  });

  beforeEach(async () => {
    await resetAndSeed(dataSource);
  });

  afterAll(async () => {
    await app.close();
  });

  it('returns summary indicators for the full product set', async () => {
    const response = await request(app.getHttpServer())
      .get('/dashboard/summary')
      .expect(200);

    expect(response.body.data.total_products).toBe(PRODUCT_SEEDS.length);
    expect(response.body.data.average_margin).toEqual(expect.any(String));
    expect(response.body.data.below_target_count).toBeGreaterThan(0);
    expect(response.body.data.average_profit).toEqual(expect.any(String));
    expect(response.body.data.distribution).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ status: 'meets' }),
        expect.objectContaining({ status: 'undefined' }),
      ]),
    );
    expect(response.body.data.categories.length).toBeGreaterThan(0);
    expect(response.body.data.review_products.length).toBeGreaterThan(0);
    expectProductContract(
      response.body.data.review_products[0] as Record<string, unknown>,
    );
  });
});
