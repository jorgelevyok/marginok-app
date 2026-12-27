import type { INestApplication } from '@nestjs/common';
import { simulateProductSchema } from '@marginok/shared';
import request from 'supertest';
import { App } from 'supertest/types.js';
import type { DataSource } from 'typeorm';
import { PRODUCT_SEEDS } from '../src/database/seeds/catalog.seed-data.js';
import { Product } from '../src/modules/products/product.entity.js';
import {
  expectSafeErrorBody,
  expectSimulationContract,
  zodMessages,
} from './helpers/api-contract.js';
import {
  createTestApp,
  resetAndSeed,
} from './helpers/create-test-app.js';

const PLAYADITO_UUID = PRODUCT_SEEDS[0]?.uuid ?? '';
const MISSING_UUID = '22222222-2222-4222-8222-222222222299';

describe('POST /products/:uuid/simulate (integration)', () => {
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

  it('simulates a valid cost increase without persisting changes', async () => {
    const response = await request(app.getHttpServer())
      .post(`/products/${PLAYADITO_UUID}/simulate`)
      .send({ inflation_percentage: '10.00' })
      .expect(200);

    expect(response.body.data).toEqual({
      uuid: PLAYADITO_UUID,
      original_cost: '2850.00',
      adjusted_cost: '3135.00',
      current_sale_price: '3990.00',
      suggested_price: '4354.17',
      target_margin: '28.00',
      price_difference: '364.17',
      resulting_margin: '21.43',
    });
    expectSimulationContract(response.body.data as Record<string, unknown>);

    const persisted = await dataSource.getRepository(Product).findOne({
      where: { uuid: PLAYADITO_UUID },
    });
    expect(persisted?.cost).toBe('2850.00');
    expect(persisted?.salePrice).toBe('3990.00');
    expect(persisted?.targetMargin).toBe('28.00');
  });

  it('keeps the cost unchanged when the increase is 0%', async () => {
    const response = await request(app.getHttpServer())
      .post(`/products/${PLAYADITO_UUID}/simulate`)
      .send({ inflation_percentage: '0' })
      .expect(200);

    expect(response.body.data.adjusted_cost).toBe('2850.00');
    expect(response.body.data.original_cost).toBe('2850.00');
  });

  it('applies a 10% cost increase', async () => {
    const response = await request(app.getHttpServer())
      .post(`/products/${PLAYADITO_UUID}/simulate`)
      .send({ inflation_percentage: 10 })
      .expect(200);

    expect(response.body.data.adjusted_cost).toBe('3135.00');
  });

  it('uses a custom desired margin', async () => {
    const response = await request(app.getHttpServer())
      .post(`/products/${PLAYADITO_UUID}/simulate`)
      .send({ inflation_percentage: '10.00', target_margin: '30.00' })
      .expect(200);

    expect(response.body.data.target_margin).toBe('30.00');
    expect(response.body.data.suggested_price).toBe('4478.58');
  });

  it('rejects an invalid desired margin with the shared Zod messages', async () => {
    const payload = { inflation_percentage: '10.00', target_margin: 100 };
    const response = await request(app.getHttpServer())
      .post(`/products/${PLAYADITO_UUID}/simulate`)
      .send(payload)
      .expect(400);

    expect(response.body.message).toEqual(zodMessages(simulateProductSchema, payload));
    expectSafeErrorBody(response.body);
  });

  it('returns 404 when the product does not exist', async () => {
    const response = await request(app.getHttpServer())
      .post(`/products/${MISSING_UUID}/simulate`)
      .send({ inflation_percentage: '10.00' })
      .expect(404);

    expect(response.body.message).toBe('El producto no existe');
  });

  it('keeps monetary precision to two decimals', async () => {
    const categories = await request(app.getHttpServer()).get('/categories');
    const created = await request(app.getHttpServer())
      .post('/products')
      .send({
        name: 'Producto de precisión',
        sku: 'TEST-PREC-1010',
        category_uuid: categories.body.data[0].uuid as string,
        cost: '10.10',
        sale_price: '20.00',
        target_margin: '25.00',
      })
      .expect(201);

    const response = await request(app.getHttpServer())
      .post(`/products/${created.body.data.uuid as string}/simulate`)
      .send({ inflation_percentage: '10.00' })
      .expect(200);

    expect(response.body.data.adjusted_cost).toBe('11.11');
    expectSimulationContract(response.body.data as Record<string, unknown>);
  });
});
