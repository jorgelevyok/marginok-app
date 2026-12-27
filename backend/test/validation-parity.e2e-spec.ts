import type { INestApplication } from '@nestjs/common';
import { createProductSchema } from '@marginok/shared';
import request from 'supertest';
import { App } from 'supertest/types.js';
import type { DataSource } from 'typeorm';
import { CATEGORY_SEEDS } from '../src/database/seeds/catalog.seed-data.js';
import { zodMessages } from './helpers/api-contract.js';
import { createTestApp, resetAndSeed } from './helpers/create-test-app.js';

const ALMACEN_UUID = CATEGORY_SEEDS[0]?.uuid ?? '';

describe('Shared Zod validation parity (integration)', () => {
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

  it('rejects a negative cost with the same message used by the form schema', async () => {
    const payload = {
      name: 'Producto inválido',
      sku: 'TEST-NEG-COST',
      category_uuid: ALMACEN_UUID,
      cost: '-10',
      sale_price: '150.00',
      target_margin: '25.00',
    };
    const formMessages = zodMessages(createProductSchema, payload);
    const response = await request(app.getHttpServer())
      .post('/products')
      .send(payload)
      .expect(400);

    expect(formMessages).toContain('El valor monetario no puede ser negativo');
    expect(response.body.message).toEqual(formMessages);
  });

  it('rejects an invalid desired margin with the same message used by the form schema', async () => {
    const payload = {
      name: 'Producto inválido',
      sku: 'TEST-BAD-MARGIN',
      category_uuid: ALMACEN_UUID,
      cost: '100.00',
      sale_price: '150.00',
      target_margin: '100',
    };
    const formMessages = zodMessages(createProductSchema, payload);
    const response = await request(app.getHttpServer())
      .post('/products')
      .send(payload)
      .expect(400);

    expect(formMessages).toContain(
      'El margen deseado debe ser mayor o igual a 0 y menor a 100, con hasta 2 decimales',
    );
    expect(response.body.message).toEqual(formMessages);
  });
});
