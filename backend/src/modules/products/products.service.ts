import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  calculateCostSimulation,
  getMarginStatus,
  type CreateProduct,
  type ProductListQuery,
  type ProductSortBy,
  type SimulateProduct,
  type UpdateProduct,
} from '@marginok/shared';
import { Repository } from 'typeorm';
import { isUniqueViolation } from '../../common/database/is-unique-violation.js';
import { Category } from '../categories/category.entity.js';
import { Product } from './product.entity.js';
import {
  toProductResponse,
  type ProductItemResponse,
  type ProductListResponse,
  type ProductSimulationResponse,
} from './product.response.js';

const SORT_COLUMNS: Record<ProductSortBy, string> = {
  name: 'product.name',
  sku: 'product.sku',
  cost: 'product.cost',
  sale_price: 'product.salePrice',
  target_margin: 'product.targetMargin',
  created_at: 'product.createdAt',
};

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product)
    private readonly products: Repository<Product>,
    @InjectRepository(Category)
    private readonly categories: Repository<Category>,
  ) {}

  async findAll(query: ProductListQuery): Promise<ProductListResponse> {
    const qb = this.products
      .createQueryBuilder('product')
      .innerJoinAndSelect('product.category', 'category');

    if (query.search) {
      qb.andWhere(
        "(product.name ILIKE :search ESCAPE '\\' OR product.sku ILIKE :search ESCAPE '\\')",
        { search: `%${escapeLikePattern(query.search)}%` },
      );
    }

    if (query.category_uuid) {
      qb.andWhere('category.uuid = :categoryUuid', {
        categoryUuid: query.category_uuid,
      });
    }

    const sortOrder = query.sort_order === 'desc' ? 'DESC' : 'ASC';
    qb.orderBy(SORT_COLUMNS[query.sort_by], sortOrder).addOrderBy(
      'product.uuid',
      'ASC',
    );

    if (query.margin_status) {
      const products = (await qb.getMany())
        .map(toProductResponse)
        .filter(
          (product) =>
            getMarginStatus(product.current_margin, product.target_margin) ===
            query.margin_status,
        );
      const total = products.length;
      const start = (query.page - 1) * query.limit;

      return {
        data: products.slice(start, start + query.limit),
        meta: {
          page: query.page,
          limit: query.limit,
          total,
          totalPages: total === 0 ? 0 : Math.ceil(total / query.limit),
        },
      };
    }

    const [products, total] = await qb
      .skip((query.page - 1) * query.limit)
      .take(query.limit)
      .getManyAndCount();

    return {
      data: products.map(toProductResponse),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: total === 0 ? 0 : Math.ceil(total / query.limit),
      },
    };
  }

  async findAllResponses(): Promise<ReturnType<typeof toProductResponse>[]> {
    const products = await this.products.find({
      relations: { category: true },
      order: { name: 'ASC', uuid: 'ASC' },
    });

    return products.map(toProductResponse);
  }

  async findOne(uuid: string): Promise<ProductItemResponse> {
    const product = await this.findProductByUuid(uuid);
    return { data: toProductResponse(product) };
  }

  async create(dto: CreateProduct): Promise<ProductItemResponse> {
    const category = await this.findCategoryByUuid(dto.category_uuid);

    try {
      const saved = await this.products.save(
        this.products.create({
          name: dto.name,
          sku: dto.sku,
          categoryId: category.id,
          category,
          cost: dto.cost,
          salePrice: dto.sale_price,
          targetMargin: dto.target_margin,
        }),
      );

      return this.findOne(saved.uuid);
    } catch (error) {
      this.rethrowSkuConflict(error);
    }
  }

  async update(uuid: string, dto: UpdateProduct): Promise<ProductItemResponse> {
    const product = await this.findProductByUuid(uuid);
    const changes: Partial<
      Pick<Product, 'name' | 'sku' | 'cost' | 'salePrice' | 'targetMargin' | 'categoryId'>
    > = {};

    if (dto.name !== undefined) {
      changes.name = dto.name;
    }
    if (dto.sku !== undefined) {
      changes.sku = dto.sku;
    }
    if (dto.cost !== undefined) {
      changes.cost = dto.cost;
    }
    if (dto.sale_price !== undefined) {
      changes.salePrice = dto.sale_price;
    }
    if (dto.target_margin !== undefined) {
      changes.targetMargin = dto.target_margin;
    }
    if (dto.category_uuid !== undefined) {
      const category = await this.findCategoryByUuid(dto.category_uuid);
      changes.categoryId = category.id;
    }

    try {
      const result = await this.products.update({ id: product.id }, changes);

      if (!result.affected) {
        throw new NotFoundException('El producto no existe');
      }
    } catch (error) {
      this.rethrowSkuConflict(error);
    }

    return this.findOne(uuid);
  }

  async simulate(
    uuid: string,
    dto: SimulateProduct,
  ): Promise<ProductSimulationResponse> {
    const product = await this.findProductByUuid(uuid);
    const targetMargin = dto.target_margin ?? product.targetMargin;

    return {
      data: {
        uuid: product.uuid,
        ...calculateCostSimulation({
          cost: product.cost,
          salePrice: product.salePrice,
          targetMargin,
          inflationPercentage: dto.inflation_percentage,
        }),
      },
    };
  }

  async remove(uuid: string): Promise<void> {
    const result = await this.products.delete({ uuid });

    if (!result.affected) {
      throw new NotFoundException('El producto no existe');
    }
  }

  private async findProductByUuid(uuid: string): Promise<Product> {
    const product = await this.products.findOne({
      where: { uuid },
      relations: { category: true },
    });

    if (!product) {
      throw new NotFoundException('El producto no existe');
    }

    return product;
  }

  private async findCategoryByUuid(uuid: string): Promise<Category> {
    const category = await this.categories.findOne({ where: { uuid } });

    if (!category) {
      throw new NotFoundException('La categoría no existe');
    }

    return category;
  }

  private rethrowSkuConflict(error: unknown): never {
    if (isUniqueViolation(error)) {
      throw new ConflictException('Ya existe un producto con ese SKU');
    }

    throw error;
  }
}

function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, '\\$&');
}
