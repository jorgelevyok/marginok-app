import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { ProductsController } from './products.controller.js';
import { ProductsService } from './products.service.js';

describe('ProductsController', () => {
  let app: INestApplication<App>;
  const productsService = {
    findAll: vi.fn(),
    findOne: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    simulate: vi.fn(),
    remove: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [ProductsController],
      providers: [
        {
          provide: ProductsService,
          useValue: productsService,
        },
      ],
    }).compile();

    app = module.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('lists products using the validated query', async () => {
    productsService.findAll.mockResolvedValue({
      data: [],
      meta: { page: 1, limit: 20, total: 0, totalPages: 0 },
    });

    const response = await request(app.getHttpServer())
      .get('/products')
      .query({ search: 'yerba', page: '1', limit: '10' })
      .expect(200);

    expect(response.body.meta).toEqual({
      page: 1,
      limit: 20,
      total: 0,
      totalPages: 0,
    });
    expect(productsService.findAll).toHaveBeenCalledWith({
      search: 'yerba',
      sort_by: 'name',
      sort_order: 'asc',
      page: 1,
      limit: 10,
    });
  });

  it('rejects an invalid product UUID with the shared Zod message', async () => {
    const response = await request(app.getHttpServer())
      .get('/products/no-es-uuid')
      .expect(400);

    expect(response.body).toMatchObject({
      statusCode: 400,
      error: 'Bad Request',
    });
    expect(response.body.message).toContain(
      'El identificador debe ser un UUID válido',
    );
    expect(productsService.findOne).not.toHaveBeenCalled();
  });

  it('rejects an invalid create payload with the original Zod messages', async () => {
    const response = await request(app.getHttpServer())
      .post('/products')
      .send({
        name: '',
        sku: 'SKU-1',
        category_uuid: 'categoria',
        cost: '-1',
        sale_price: '10.999',
        target_margin: 100,
      })
      .expect(400);

    expect(response.body.message).toEqual(
      expect.arrayContaining([
        'El nombre es obligatorio',
        'El identificador debe ser un UUID válido',
        'El valor monetario no puede ser negativo',
        'El valor monetario debe ser mayor o igual a 0, con hasta 10 dígitos enteros y 2 decimales',
        'El margen deseado debe ser mayor o igual a 0 y menor a 100, con hasta 2 decimales',
      ]),
    );
    expect(productsService.create).not.toHaveBeenCalled();
  });

  it('rejects an empty patch with the shared Zod message', async () => {
    const response = await request(app.getHttpServer())
      .patch('/products/22222222-2222-4222-8222-222222222201')
      .send({})
      .expect(400);

    expect(response.body.message).toContain(
      'Debe enviar al menos un campo para actualizar el producto',
    );
    expect(productsService.update).not.toHaveBeenCalled();
  });

  it('creates a product and returns 201', async () => {
    productsService.create.mockResolvedValue({
      data: { uuid: '22222222-2222-4222-8222-222222222299' },
    });

    await request(app.getHttpServer())
      .post('/products')
      .send({
        name: 'Yerba mate Playadito 1 kg',
        sku: 'ALM-YER-PLAY-1KG',
        category_uuid: '11111111-1111-4111-8111-111111111101',
        cost: '2850.00',
        sale_price: '3990.00',
      })
      .expect(201);

    expect(productsService.create).toHaveBeenCalledWith({
      name: 'Yerba mate Playadito 1 kg',
      sku: 'ALM-YER-PLAY-1KG',
      category_uuid: '11111111-1111-4111-8111-111111111101',
      cost: '2850.00',
      sale_price: '3990.00',
      target_margin: '0.00',
    });
  });

  it('rejects an invalid simulation payload with the shared Zod messages', async () => {
    const response = await request(app.getHttpServer())
      .post('/products/22222222-2222-4222-8222-222222222201/simulate')
      .send({ inflation_percentage: -5, target_margin: 100 })
      .expect(400);

    expect(response.body.message).toEqual(
      expect.arrayContaining([
        'El porcentaje de inflación no puede ser negativo',
        'El margen deseado debe ser mayor o igual a 0 y menor a 100, con hasta 2 decimales',
      ]),
    );
    expect(productsService.simulate).not.toHaveBeenCalled();
  });

  it('simulates a cost increase and returns 200', async () => {
    productsService.simulate.mockResolvedValue({
      data: { uuid: '22222222-2222-4222-8222-222222222201' },
    });

    await request(app.getHttpServer())
      .post('/products/22222222-2222-4222-8222-222222222201/simulate')
      .send({ inflation_percentage: '10.00' })
      .expect(200);

    expect(productsService.simulate).toHaveBeenCalledWith(
      '22222222-2222-4222-8222-222222222201',
      { inflation_percentage: '10.00' },
    );
  });

  it('deletes a product and returns 204', async () => {
    productsService.remove.mockResolvedValue(undefined);

    await request(app.getHttpServer())
      .delete('/products/22222222-2222-4222-8222-222222222201')
      .expect(204);
  });
});
