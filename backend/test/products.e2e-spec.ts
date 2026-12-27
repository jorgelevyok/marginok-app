import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';

describe('Products and categories (e2e)', () => {
  let app: INestApplication<App>;
  const createdUuids: string[] = [];

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    for (const uuid of createdUuids) {
      await request(app.getHttpServer()).delete(`/products/${uuid}`);
    }
    await app.close();
  });

  it('GET /categories returns public category data', async () => {
    const response = await request(app.getHttpServer())
      .get('/categories')
      .expect(200);

    expect(response.body.data.length).toBeGreaterThan(0);
    expect(response.body.data[0]).toEqual(
      expect.objectContaining({
        uuid: expect.any(String),
        name: expect.any(String),
      }),
    );
    expect(response.body.data[0].id).toBeUndefined();
  });

  it('GET /products returns pagination metadata', async () => {
    const response = await request(app.getHttpServer())
      .get('/products')
      .query({ page: 1, limit: 5, search: 'yerba' })
      .expect(200);

    expect(response.body.meta).toEqual(
      expect.objectContaining({
        page: 1,
        limit: 5,
        total: expect.any(Number),
        totalPages: expect.any(Number),
      }),
    );
    expect(response.body.data[0]?.id).toBeUndefined();
  });

  it('POST /products rejects invalid data with shared Zod messages', async () => {
    const response = await request(app.getHttpServer())
      .post('/products')
      .send({
        name: '',
        sku: '',
        category_uuid: 'no-uuid',
        cost: '-5',
        sale_price: 'abc',
        target_margin: 100,
      })
      .expect(400);

    expect(response.body.message).toEqual(
      expect.arrayContaining([
        'El nombre es obligatorio',
        'El SKU es obligatorio',
        'El identificador debe ser un UUID válido',
        'El valor monetario no puede ser negativo',
      ]),
    );
  });

  it('creates, reads, updates and rejects a duplicated SKU', async () => {
    const categories = await request(app.getHttpServer()).get('/categories');
    const categoryUuid = categories.body.data[0].uuid as string;
    const sku = `TEST-CRUD-${Date.now()}`;

    const created = await request(app.getHttpServer())
      .post('/products')
      .send({
        name: 'Producto de prueba CRUD',
        sku,
        category_uuid: categoryUuid,
        cost: '100.00',
        sale_price: '150.00',
        target_margin: '25.00',
      })
      .expect(201);

    createdUuids.push(created.body.data.uuid as string);
    expect(created.body.data.id).toBeUndefined();

    await request(app.getHttpServer())
      .get(`/products/${created.body.data.uuid}`)
      .expect(200);

    await request(app.getHttpServer())
      .patch(`/products/${created.body.data.uuid}`)
      .send({ sale_price: '175.50' })
      .expect(200);

    const duplicate = await request(app.getHttpServer())
      .post('/products')
      .send({
        name: 'Producto duplicado',
        sku,
        category_uuid: categoryUuid,
        cost: '100.00',
        sale_price: '150.00',
      })
      .expect(409);

    expect(duplicate.body.message).toBe('Ya existe un producto con ese SKU');

    await request(app.getHttpServer())
      .get('/products/22222222-2222-4222-8222-222222222299')
      .expect(404);
  });
});
