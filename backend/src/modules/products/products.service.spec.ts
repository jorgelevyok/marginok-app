import {
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { QueryFailedError } from 'typeorm';
import { Category } from '../categories/category.entity.js';
import { Product } from './product.entity.js';
import { ProductsService } from './products.service.js';

const category: Category = {
  id: 1,
  uuid: '11111111-1111-4111-8111-111111111101',
  name: 'Almacén',
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
};

const product: Product = {
  id: 10,
  uuid: '22222222-2222-4222-8222-222222222201',
  categoryId: 1,
  category,
  name: 'Yerba mate Playadito 1 kg',
  sku: 'ALM-YER-PLAY-1KG',
  cost: '2850.00',
  salePrice: '3990.00',
  targetMargin: '28.00',
  createdAt: new Date('2026-01-03T00:00:00.000Z'),
  updatedAt: new Date('2026-01-04T00:00:00.000Z'),
};

describe('ProductsService', () => {
  let service: ProductsService;
  const products = {
    createQueryBuilder: vi.fn(),
    findOne: vi.fn(),
    create: vi.fn(),
    save: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  };
  const categories = {
    findOne: vi.fn(),
  };
  const queryBuilder = {
    innerJoinAndSelect: vi.fn().mockReturnThis(),
    andWhere: vi.fn().mockReturnThis(),
    orderBy: vi.fn().mockReturnThis(),
    addOrderBy: vi.fn().mockReturnThis(),
    skip: vi.fn().mockReturnThis(),
    take: vi.fn().mockReturnThis(),
    getManyAndCount: vi.fn(),
    getMany: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    products.createQueryBuilder.mockReturnValue(queryBuilder);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProductsService,
        { provide: getRepositoryToken(Product), useValue: products },
        { provide: getRepositoryToken(Category), useValue: categories },
      ],
    }).compile();

    service = module.get(ProductsService);
  });

  it('lists products with search, category filter, sorting and pagination metadata', async () => {
    queryBuilder.getManyAndCount.mockResolvedValue([[product], 1]);

    await expect(
      service.findAll({
        search: 'yerba',
        category_uuid: category.uuid,
        sort_by: 'sale_price',
        sort_order: 'desc',
        page: 2,
        limit: 10,
      }),
    ).resolves.toEqual({
      data: [
        {
          uuid: product.uuid,
          name: product.name,
          sku: product.sku,
          cost: product.cost,
          sale_price: product.salePrice,
          target_margin: product.targetMargin,
          profit: '1140.00',
          current_margin: '28.57',
          suggested_price: '3958.34',
          markup: '40.00',
          price_difference: '-31.66',
          category: { uuid: category.uuid, name: category.name },
          created_at: '2026-01-03T00:00:00.000Z',
          updated_at: '2026-01-04T00:00:00.000Z',
        },
      ],
      meta: { page: 2, limit: 10, total: 1, totalPages: 1 },
    });

    expect(queryBuilder.andWhere).toHaveBeenCalledWith(
      "(product.name ILIKE :search ESCAPE '\\' OR product.sku ILIKE :search ESCAPE '\\')",
      { search: '%yerba%' },
    );
    expect(queryBuilder.andWhere).toHaveBeenCalledWith(
      'category.uuid = :categoryUuid',
      { categoryUuid: category.uuid },
    );
    expect(queryBuilder.orderBy).toHaveBeenCalledWith('product.salePrice', 'DESC');
    expect(queryBuilder.addOrderBy).toHaveBeenCalledWith('product.uuid', 'ASC');
    expect(queryBuilder.skip).toHaveBeenCalledWith(10);
    expect(queryBuilder.take).toHaveBeenCalledWith(10);
  });

  it('returns a product by public UUID', async () => {
    products.findOne.mockResolvedValue(product);

    await expect(service.findOne(product.uuid)).resolves.toMatchObject({
      data: { uuid: product.uuid, sku: product.sku },
    });
  });

  it('throws 404 when the product UUID does not exist', async () => {
    products.findOne.mockResolvedValue(null);

    await expect(service.findOne(product.uuid)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('creates a product when the category exists', async () => {
    categories.findOne.mockResolvedValue(category);
    products.create.mockReturnValue(product);
    products.save.mockResolvedValue(product);
    products.findOne.mockResolvedValue(product);

    await expect(
      service.create({
        name: product.name,
        sku: product.sku,
        category_uuid: category.uuid,
        cost: product.cost,
        sale_price: product.salePrice,
        target_margin: product.targetMargin,
      }),
    ).resolves.toMatchObject({
      data: { uuid: product.uuid },
    });
  });

  it('throws 404 when creating a product with a missing category', async () => {
    categories.findOne.mockResolvedValue(null);

    await expect(
      service.create({
        name: product.name,
        sku: product.sku,
        category_uuid: category.uuid,
        cost: product.cost,
        sale_price: product.salePrice,
        target_margin: product.targetMargin,
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('throws 409 when the SKU is already used', async () => {
    categories.findOne.mockResolvedValue(category);
    products.create.mockReturnValue(product);
    products.save.mockRejectedValue(
      new QueryFailedError('INSERT', [], Object.assign(new Error('duplicate'), { code: '23505' })),
    );

    await expect(
      service.create({
        name: product.name,
        sku: product.sku,
        category_uuid: category.uuid,
        cost: product.cost,
        sale_price: product.salePrice,
        target_margin: product.targetMargin,
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('updates a product and validates the new category', async () => {
    products.findOne.mockResolvedValue(product);
    categories.findOne.mockResolvedValue(category);
    products.update.mockResolvedValue({ affected: 1 });

    await expect(
      service.update(product.uuid, {
        sale_price: '4100.00',
        category_uuid: category.uuid,
      }),
    ).resolves.toMatchObject({
      data: { uuid: product.uuid },
    });

    expect(products.update).toHaveBeenCalledWith(
      { id: product.id },
      { salePrice: '4100.00', categoryId: category.id },
    );
  });

  it('simulates a cost increase without persisting changes', async () => {
    products.findOne.mockResolvedValue(product);

    await expect(
      service.simulate(product.uuid, { inflation_percentage: '10.00' }),
    ).resolves.toEqual({
      data: {
        uuid: product.uuid,
        original_cost: '2850.00',
        adjusted_cost: '3135.00',
        current_sale_price: '3990.00',
        suggested_price: '4354.17',
        target_margin: '28.00',
        price_difference: '364.17',
        resulting_margin: '21.43',
      },
    });

    expect(products.update).not.toHaveBeenCalled();
    expect(products.save).not.toHaveBeenCalled();
  });

  it('filters products by calculated margin status before paginating', async () => {
    queryBuilder.getMany.mockResolvedValue([
      product,
      {
        id: 11,
        uuid: '22222222-2222-4222-8222-222222222221',
        categoryId: 1,
        category,
        name: 'Carne picada común por kg',
        sku: 'FIA-CAR-PIC-KG',
        cost: '6200.00',
        salePrice: '5490.00',
        targetMargin: '25.00',
        createdAt: product.createdAt,
        updatedAt: product.updatedAt,
      },
    ]);

    await expect(
      service.findAll({
        margin_status: 'negative',
        sort_by: 'name',
        sort_order: 'asc',
        page: 1,
        limit: 10,
      }),
    ).resolves.toMatchObject({
      data: [{ sku: 'FIA-CAR-PIC-KG' }],
      meta: { page: 1, limit: 10, total: 1, totalPages: 1 },
    });
    expect(queryBuilder.getManyAndCount).not.toHaveBeenCalled();
  });

  it('deletes a product by UUID', async () => {
    products.delete.mockResolvedValue({ affected: 1 });

    await expect(service.remove(product.uuid)).resolves.toBeUndefined();
  });

  it('throws 404 when deleting a missing product', async () => {
    products.delete.mockResolvedValue({ affected: 0 });

    await expect(service.remove(product.uuid)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
