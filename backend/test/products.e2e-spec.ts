import type { INestApplication } from '@nestjs/common';
import {
  createProductSchema,
  productListQuerySchema,
  updateProductSchema,
  uuidSchema,
} from '@marginok/shared';
import request from 'supertest';
import { App } from 'supertest/types.js';
import type { DataSource } from 'typeorm';
import {
  CATEGORY_SEEDS,
  PRODUCT_SEEDS,
} from '../src/database/seeds/catalog.seed-data.js';
import { Product } from '../src/modules/products/product.entity.js';
import {
  expectMoney,
  expectNoInternalIdentifiers,
  expectProductContract,
  expectSafeErrorBody,
  zodMessages,
} from './helpers/api-contract.js';
import {
  createTestApp,
  resetAndSeed,
} from './helpers/create-test-app.js';

const ALMACEN_UUID = CATEGORY_SEEDS[0]?.uuid ?? '';
const PLAYADITO_UUID = PRODUCT_SEEDS[0]?.uuid ?? '';
const MISSING_UUID = '22222222-2222-4222-8222-222222222299';
const MISSING_CATEGORY_UUID = '11111111-1111-4111-8111-111111111199';

describe('Products (integration)', () => {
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

  describe('GET /products', () => {
    it('lists products with calculated indicators and pagination metadata', async () => {
      const response = await request(app.getHttpServer())
        .get('/products')
        .expect(200);

      expect(response.body.data.length).toBeGreaterThan(0);
      expect(response.body.meta).toEqual({
        page: 1,
        limit: 20,
        total: PRODUCT_SEEDS.length,
        totalPages: 1,
      });
      expectProductContract(response.body.data[0] as Record<string, unknown>);
      expectNoInternalIdentifiers(response.body);
    });

    it('paginates results and returns metadata', async () => {
      const response = await request(app.getHttpServer())
        .get('/products')
        .query({ page: 2, limit: 5 })
        .expect(200);

      expect(response.body.data).toHaveLength(5);
      expect(response.body.meta).toEqual({
        page: 2,
        limit: 5,
        total: PRODUCT_SEEDS.length,
        totalPages: 4,
      });
    });

    it('searches by name and SKU', async () => {
      const byName = await request(app.getHttpServer())
        .get('/products')
        .query({ search: 'yerba' })
        .expect(200);
      const bySku = await request(app.getHttpServer())
        .get('/products')
        .query({ search: 'ALM-YER-PLAY' })
        .expect(200);

      expect(byName.body.data).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ sku: 'ALM-YER-PLAY-1KG' }),
        ]),
      );
      expect(bySku.body.data).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ name: 'Yerba mate Playadito 1 kg' }),
        ]),
      );
    });

    it('filters by margin status across the full catalog', async () => {
      const response = await request(app.getHttpServer())
        .get('/products')
        .query({ margin_status: 'below', limit: 100 })
        .expect(200);

      expect(response.body.data.length).toBeGreaterThan(0);
      expect(
        response.body.data.every(
          (product: { current_margin: string | null; target_margin: string }) =>
            product.current_margin !== null &&
            Number(product.current_margin) >= 0 &&
            Number(product.current_margin) < Number(product.target_margin),
        ),
      ).toBe(true);
      expect(response.body.meta.total).toBe(response.body.data.length);
    });

    it('filters by category UUID', async () => {
      const response = await request(app.getHttpServer())
        .get('/products')
        .query({ category_uuid: ALMACEN_UUID, limit: 100 })
        .expect(200);

      expect(response.body.data.length).toBeGreaterThan(0);
      expect(
        response.body.data.every(
          (product: { category: { uuid: string } }) =>
            product.category.uuid === ALMACEN_UUID,
        ),
      ).toBe(true);
    });

    it('sorts ascending and descending', async () => {
      const ascending = await request(app.getHttpServer())
        .get('/products')
        .query({ sort_by: 'cost', sort_order: 'asc', limit: 100 })
        .expect(200);
      const descending = await request(app.getHttpServer())
        .get('/products')
        .query({ sort_by: 'cost', sort_order: 'desc', limit: 100 })
        .expect(200);

      const ascCosts = ascending.body.data.map(
        (product: { cost: string }) => product.cost,
      );
      const descCosts = descending.body.data.map(
        (product: { cost: string }) => product.cost,
      );

      expect(ascCosts).toEqual([...ascCosts].sort((left, right) => Number(left) - Number(right)));
      expect(descCosts).toEqual([...ascCosts].reverse());
    });

    it('returns an empty list when nothing matches', async () => {
      const response = await request(app.getHttpServer())
        .get('/products')
        .query({ search: 'producto-inexistente-xyz' })
        .expect(200);

      expect(response.body).toEqual({
        data: [],
        meta: { page: 1, limit: 20, total: 0, totalPages: 0 },
      });
    });

    it('rejects invalid query params with the shared Zod messages', async () => {
      const query = {
        page: '0',
        limit: '101',
        sort_by: 'stock',
        category_uuid: 'lacteos',
        margin_status: 'ok',
      };
      const response = await request(app.getHttpServer())
        .get('/products')
        .query(query)
        .expect(400);

      expect(response.body.message).toEqual(zodMessages(productListQuerySchema, query));
      expectSafeErrorBody(response.body);
    });
  });

  describe('GET /products/:uuid', () => {
    it('returns an existing product', async () => {
      const response = await request(app.getHttpServer())
        .get(`/products/${PLAYADITO_UUID}`)
        .expect(200);

      expect(response.body.data.uuid).toBe(PLAYADITO_UUID);
      expectProductContract(response.body.data as Record<string, unknown>);
      expectNoInternalIdentifiers(response.body);
    });

    it('returns 404 for a missing product', async () => {
      const response = await request(app.getHttpServer())
        .get(`/products/${MISSING_UUID}`)
        .expect(404);

      expect(response.body.message).toBe('El producto no existe');
      expectSafeErrorBody(response.body);
    });

    it('returns 400 for an invalid UUID', async () => {
      const response = await request(app.getHttpServer())
        .get('/products/no-es-uuid')
        .expect(400);

      expect(response.body.message).toEqual(zodMessages(uuidSchema, 'no-es-uuid'));
      expectSafeErrorBody(response.body);
    });
  });

  describe('POST /products', () => {
    const validPayload = {
      name: 'Mermelada La Campagnola 454 g',
      sku: 'ALM-MER-CAM-454',
      category_uuid: ALMACEN_UUID,
      cost: '1450.00',
      sale_price: '2100.00',
      target_margin: '30.00',
    };

    it('creates a product and persists it in PostgreSQL', async () => {
      const response = await request(app.getHttpServer())
        .post('/products')
        .send(validPayload)
        .expect(201);

      expectProductContract(response.body.data as Record<string, unknown>);
      expect(response.body.data.sku).toBe(validPayload.sku);
      expect(response.body.data.cost).toBe('1450.00');
      expectNoInternalIdentifiers(response.body);

      const stored = await dataSource.getRepository(Product).findOne({
        where: { uuid: response.body.data.uuid as string },
      });

      expect(stored).not.toBeNull();
      expect(stored?.sku).toBe(validPayload.sku);
      expect(stored?.cost).toBe('1450.00');
      expect(stored?.id).toEqual(expect.any(Number));
    });

    it('rejects invalid data with the exact shared Zod messages', async () => {
      const payload = {
        name: '',
        sku: '',
        category_uuid: 'no-uuid',
        cost: '-5',
        sale_price: 'abc',
        target_margin: 100,
      };
      const response = await request(app.getHttpServer())
        .post('/products')
        .send(payload)
        .expect(400);

      expect(response.body.message).toEqual(zodMessages(createProductSchema, payload));
      expectSafeErrorBody(response.body);
    });

    it('returns 409 when the SKU already exists', async () => {
      const response = await request(app.getHttpServer())
        .post('/products')
        .send({
          ...validPayload,
          sku: 'ALM-YER-PLAY-1KG',
        })
        .expect(409);

      expect(response.body.message).toBe('Ya existe un producto con ese SKU');
      expectSafeErrorBody(response.body);
    });

    it('returns 404 when the category does not exist', async () => {
      const response = await request(app.getHttpServer())
        .post('/products')
        .send({
          ...validPayload,
          category_uuid: MISSING_CATEGORY_UUID,
        })
        .expect(404);

      expect(response.body.message).toBe('La categoría no existe');
      expectSafeErrorBody(response.body);
    });
  });

  describe('PATCH /products/:uuid', () => {
    it('updates a product and recalculates financial indicators', async () => {
      const response = await request(app.getHttpServer())
        .patch(`/products/${PLAYADITO_UUID}`)
        .send({ cost: '3000.00', sale_price: '4500.00' })
        .expect(200);

      expect(response.body.data.cost).toBe('3000.00');
      expect(response.body.data.sale_price).toBe('4500.00');
      expect(response.body.data.profit).toBe('1500.00');
      expect(response.body.data.current_margin).toBe('33.33');
      expectMoney(response.body.data.suggested_price);
      expectProductContract(response.body.data as Record<string, unknown>);
    });

    it('applies a partial update without changing omitted fields', async () => {
      const response = await request(app.getHttpServer())
        .patch(`/products/${PLAYADITO_UUID}`)
        .send({ sale_price: '4100.50' })
        .expect(200);

      expect(response.body.data.sale_price).toBe('4100.50');
      expect(response.body.data.cost).toBe('2850.00');
      expect(response.body.data.sku).toBe('ALM-YER-PLAY-1KG');
      expect(response.body.data.profit).toBe('1250.50');
    });

    it('returns 404 when the product does not exist', async () => {
      const response = await request(app.getHttpServer())
        .patch(`/products/${MISSING_UUID}`)
        .send({ sale_price: '10.00' })
        .expect(404);

      expect(response.body.message).toBe('El producto no existe');
    });

    it('rejects invalid data with the exact shared Zod messages', async () => {
      const payload = { sale_price: '10.999' };
      const response = await request(app.getHttpServer())
        .patch(`/products/${PLAYADITO_UUID}`)
        .send(payload)
        .expect(400);

      expect(response.body.message).toEqual(zodMessages(updateProductSchema, payload));
    });

    it('rejects an empty patch with the shared Zod message', async () => {
      const response = await request(app.getHttpServer())
        .patch(`/products/${PLAYADITO_UUID}`)
        .send({})
        .expect(400);

      expect(response.body.message).toEqual(zodMessages(updateProductSchema, {}));
    });

    it('returns 409 when updating to a duplicated SKU', async () => {
      const response = await request(app.getHttpServer())
        .patch(`/products/${PLAYADITO_UUID}`)
        .send({ sku: 'ALM-ACE-COC-900' })
        .expect(409);

      expect(response.body.message).toBe('Ya existe un producto con ese SKU');
    });
  });

  describe('DELETE /products/:uuid', () => {
    it('deletes a product permanently', async () => {
      await request(app.getHttpServer())
        .delete(`/products/${PLAYADITO_UUID}`)
        .expect(204);

      await request(app.getHttpServer())
        .get(`/products/${PLAYADITO_UUID}`)
        .expect(404);

      const stored = await dataSource.getRepository(Product).findOne({
        where: { uuid: PLAYADITO_UUID },
      });
      expect(stored).toBeNull();
    });

    it('returns 404 when the product does not exist', async () => {
      const response = await request(app.getHttpServer())
        .delete(`/products/${MISSING_UUID}`)
        .expect(404);

      expect(response.body.message).toBe('El producto no existe');
      expectSafeErrorBody(response.body);
    });
  });
});
