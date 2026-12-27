import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import type { DataSource } from 'typeorm';
import { CATEGORY_SEEDS } from '../src/database/seeds/catalog.seed-data.js';
import {
  expectNoInternalIdentifiers,
  expectUuid,
} from './helpers/api-contract.js';
import {
  createTestApp,
  resetAndSeed,
} from './helpers/create-test-app.js';

describe('GET /categories (integration)', () => {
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

  it('returns the seeded categories with public UUIDs and without numeric ids', async () => {
    const response = await request(app.getHttpServer())
      .get('/categories')
      .expect(200);

    expect(response.body.data).toHaveLength(CATEGORY_SEEDS.length);
    expect(
      new Set(
        (response.body.data as Array<{ uuid: string }>).map(
          (category) => category.uuid,
        ),
      ),
    ).toEqual(new Set(CATEGORY_SEEDS.map((category) => category.uuid)));

    for (const category of response.body.data as Array<Record<string, unknown>>) {
      expectUuid(category.uuid);
      expect(typeof category.name).toBe('string');
      expect(typeof category.created_at).toBe('string');
      expect(typeof category.updated_at).toBe('string');
      expect(category).not.toHaveProperty('id');
    }

    expectNoInternalIdentifiers(response.body);
  });
});
