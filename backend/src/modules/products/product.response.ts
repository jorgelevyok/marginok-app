import type { Product } from './product.entity.js';

export type ProductCategoryResponse = {
  uuid: string;
  name: string;
};

export type ProductResponse = {
  uuid: string;
  name: string;
  sku: string;
  cost: string;
  sale_price: string;
  target_margin: string;
  category: ProductCategoryResponse;
  created_at: string;
  updated_at: string;
};

export type PaginationMeta = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type ProductListResponse = {
  data: ProductResponse[];
  meta: PaginationMeta;
};

export type ProductItemResponse = {
  data: ProductResponse;
};

export function toProductResponse(product: Product): ProductResponse {
  return {
    uuid: product.uuid,
    name: product.name,
    sku: product.sku,
    cost: product.cost,
    sale_price: product.salePrice,
    target_margin: product.targetMargin,
    category: {
      uuid: product.category.uuid,
      name: product.category.name,
    },
    created_at: product.createdAt.toISOString(),
    updated_at: product.updatedAt.toISOString(),
  };
}
