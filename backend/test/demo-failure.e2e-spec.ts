import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import type { DataSource } from 'typeorm';
import { PRODUCT_SEEDS } from '../src/database/seeds/catalog.seed-data.js';
import { Product } from '../src/modules/products/product.entity.js';
import { DEMO_FAILURE_MESSAGE } from '../src/common/demo/demo-failure.js';
import { createTestApp, resetAndSeed } from './helpers/create-test-app.js';

const PLAYADITO_UUID = PRODUCT_SEEDS[0]?.uuid ?? '';

describe('Controlled demo failures (integration)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;
  const originalFlag = process.env.ENABLE_DEMO_FAILURES;
  const originalNodeEnv = process.env.NODE_ENV;

  beforeAll(async () => {
    ({ app, dataSource } = await createTestApp());
  });

  beforeEach(async () => {
    process.env.ENABLE_DEMO_FAILURES = 'false';
    process.env.NODE_ENV = 'test';
    await resetAndSeed(dataSource);
  });

  afterAll(async () => {
    process.env.ENABLE_DEMO_FAILURES = originalFlag;
    process.env.NODE_ENV = originalNodeEnv;
    await app.close();
  });

  async function readStoredProduct() {
    return dataSource.getRepository(Product).findOne({
      where: { uuid: PLAYADITO_UUID },
    });
  }

  it('ignores the demo header when the mechanism is disabled', async () => {
    const response = await request(app.getHttpServer())
      .patch(`/products/${PLAYADITO_UUID}`)
      .set('X-Demo-Failure', '1')
      .send({ sale_price: '4100.50' })
      .expect(200);

    expect(response.body.data.sale_price).toBe('4100.50');
    const stored = await readStoredProduct();
    expect(stored?.salePrice).toBe('4100.50');
  });

  it('returns HTTP 500 before persisting when the mechanism is enabled', async () => {
    process.env.ENABLE_DEMO_FAILURES = 'true';
    const before = await readStoredProduct();
    const started = Date.now();

    const response = await request(app.getHttpServer())
      .patch(`/products/${PLAYADITO_UUID}`)
      .set('X-Demo-Failure', '1')
      .send({ sale_price: '4999.00', cost: '3100.00' })
      .expect(500);

    expect(Date.now() - started).toBeGreaterThanOrEqual(1400);
    expect(response.body.message).toBe(DEMO_FAILURE_MESSAGE);

    const stored = await readStoredProduct();
    expect(stored?.salePrice).toBe(before?.salePrice);
    expect(stored?.cost).toBe(before?.cost);
    expect(stored?.salePrice).toBe('3990.00');
  });

  it('does not activate in production even if the header is sent', async () => {
    process.env.ENABLE_DEMO_FAILURES = 'true';
    process.env.NODE_ENV = 'production';

    const response = await request(app.getHttpServer())
      .patch(`/products/${PLAYADITO_UUID}`)
      .set('X-Demo-Failure', '1')
      .send({ sale_price: '4200.00' })
      .expect(200);

    expect(response.body.data.sale_price).toBe('4200.00');
    const stored = await readStoredProduct();
    expect(stored?.salePrice).toBe('4200.00');
  });

  it('keeps normal updates working when the header is omitted', async () => {
    process.env.ENABLE_DEMO_FAILURES = 'true';

    const response = await request(app.getHttpServer())
      .patch(`/products/${PLAYADITO_UUID}`)
      .send({ sale_price: '4050.00' })
      .expect(200);

    expect(response.body.data.sale_price).toBe('4050.00');
    const stored = await readStoredProduct();
    expect(stored?.salePrice).toBe('4050.00');
  });
});
