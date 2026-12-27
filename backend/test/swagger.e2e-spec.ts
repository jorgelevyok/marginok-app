import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { createTestApp } from './helpers/create-test-app.js';

describe('Swagger (integration)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    ({ app } = await createTestApp());
  });

  afterAll(async () => {
    await app.close();
  });

  it('serves the Swagger UI at /api/docs', async () => {
    const response = await request(app.getHttpServer()).get('/api/docs').expect(200);

    expect(response.text).toContain('swagger-ui');
    expect(response.text).toContain('MargenOK API');
  });

  it('exposes the OpenAPI document at /api/docs-json', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/docs-json')
      .expect(200);

    expect(response.body.info).toMatchObject({
      title: 'MargenOK API',
      version: '1.0.0',
    });
    expect(response.body.paths['/products']).toBeDefined();
    expect(response.body.paths['/products/{uuid}']).toBeDefined();
    expect(response.body.paths['/products/{uuid}/simulate']).toBeDefined();
    expect(response.body.paths['/categories']).toBeDefined();
    expect(response.body.paths['/dashboard/summary']).toBeDefined();
    expect(response.body.paths['/health']).toBeDefined();
    expect(response.body.paths['/products'].get.parameters).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: 'search', in: 'query' }),
        expect.objectContaining({ name: 'category_uuid', in: 'query' }),
        expect.objectContaining({ name: 'sort_by', in: 'query' }),
        expect.objectContaining({ name: 'sort_order', in: 'query' }),
        expect.objectContaining({ name: 'page', in: 'query' }),
        expect.objectContaining({ name: 'limit', in: 'query' }),
      ]),
    );
    expect(response.body.paths['/products'].post.responses['201']).toBeDefined();
    expect(response.body.paths['/products'].post.responses['400']).toBeDefined();
    expect(response.body.paths['/products'].post.responses['409']).toBeDefined();
    expect(response.body.paths['/products/{uuid}'].delete.responses['204']).toBeDefined();
    expect(JSON.stringify(response.body)).not.toMatch(/"id":/);
  });
});
