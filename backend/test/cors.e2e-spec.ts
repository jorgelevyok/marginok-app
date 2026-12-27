import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { createTestApp } from './helpers/create-test-app.js';

describe('CORS (integration)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    ({ app } = await createTestApp());
  });

  afterAll(async () => {
    await app.close();
  });

  it('allows the configured frontend origin', async () => {
    const response = await request(app.getHttpServer())
      .options('/products')
      .set('Origin', 'http://localhost:5173')
      .set('Access-Control-Request-Method', 'GET')
      .expect(204);

    expect(response.headers['access-control-allow-origin']).toBe(
      'http://localhost:5173',
    );
  });

  it('does not allow an unknown origin', async () => {
    const response = await request(app.getHttpServer())
      .get('/health')
      .set('Origin', 'http://evil.example')
      .expect(200);

    expect(response.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('does not allow the demo failure header when the mechanism is disabled', async () => {
    const response = await request(app.getHttpServer())
      .options('/products')
      .set('Origin', 'http://localhost:5173')
      .set('Access-Control-Request-Method', 'PATCH')
      .set('Access-Control-Request-Headers', 'X-Demo-Failure')
      .expect(204);

    const allowed = String(
      response.headers['access-control-allow-headers'] ?? '',
    ).toLowerCase();
    expect(allowed.includes('x-demo-failure')).toBe(false);
  });
});

describe('CORS demo failures enabled (integration)', () => {
  let app: INestApplication<App>;
  const originalFlag = process.env.ENABLE_DEMO_FAILURES;

  beforeAll(async () => {
    process.env.ENABLE_DEMO_FAILURES = 'true';
    ({ app } = await createTestApp());
  });

  afterAll(async () => {
    process.env.ENABLE_DEMO_FAILURES = originalFlag;
    await app.close();
  });

  it('allows the demo failure header only when the mechanism is enabled', async () => {
    const response = await request(app.getHttpServer())
      .options('/products')
      .set('Origin', 'http://localhost:5173')
      .set('Access-Control-Request-Method', 'PATCH')
      .set('Access-Control-Request-Headers', 'X-Demo-Failure')
      .expect(204);

    const allowed = String(
      response.headers['access-control-allow-headers'] ?? '',
    ).toLowerCase();
    expect(allowed.includes('x-demo-failure')).toBe(true);
  });
});
