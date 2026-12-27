import {
  calculateProductMetrics,
  type CreateProduct,
  type UpdateProduct,
} from "@marginok/shared";
import type { Category, Product } from "../../api/contracts";
import { getFixtureCatalog } from "./catalog-source";

export const DUPLICATE_SKU_MESSAGE = "Ya existe un producto con ese SKU";
export const CATEGORY_NOT_FOUND_MESSAGE = "La categoría no existe";
export const PRODUCT_NOT_FOUND_MESSAGE = "El producto no existe";

export class CatalogMemoryError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CatalogMemoryError";
  }
}

export type MemoryCatalog = {
  products: Product[];
  categories: Category[];
};

function cloneCatalog(catalog = getFixtureCatalog()): MemoryCatalog {
  return {
    products: catalog.products.map((product) => ({
      ...product,
      category: { ...product.category },
    })),
    categories: catalog.categories.map((category) => ({ ...category })),
  };
}

function findCategory(
  categories: readonly Category[],
  categoryUuid: string,
): Category {
  const category = categories.find((item) => item.uuid === categoryUuid);

  if (!category) {
    throw new CatalogMemoryError(CATEGORY_NOT_FOUND_MESSAGE);
  }

  return category;
}

function assertUniqueSku(
  products: readonly Product[],
  sku: string,
  currentUuid?: string,
): void {
  const duplicated = products.some(
    (product) => product.sku === sku && product.uuid !== currentUuid,
  );

  if (duplicated) {
    throw new CatalogMemoryError(DUPLICATE_SKU_MESSAGE);
  }
}

function toProduct(
  uuid: string,
  input: CreateProduct,
  category: Category,
  createdAt: string,
  updatedAt: string,
): Product {
  const metrics = calculateProductMetrics({
    cost: input.cost,
    salePrice: input.sale_price,
    targetMargin: input.target_margin,
  });

  return {
    uuid,
    name: input.name,
    sku: input.sku,
    cost: input.cost,
    sale_price: input.sale_price,
    target_margin: input.target_margin,
    ...metrics,
    category: {
      uuid: category.uuid,
      name: category.name,
    },
    created_at: createdAt,
    updated_at: updatedAt,
  };
}

export function createMemoryCatalog(
  initial: MemoryCatalog = cloneCatalog(),
): MemoryCatalog {
  return cloneCatalog(initial);
}

export function createProductInMemory(
  catalog: MemoryCatalog,
  input: CreateProduct,
): MemoryCatalog {
  const category = findCategory(catalog.categories, input.category_uuid);
  assertUniqueSku(catalog.products, input.sku);

  const timestamp = new Date().toISOString();
  const product = toProduct(
    crypto.randomUUID(),
    input,
    category,
    timestamp,
    timestamp,
  );

  return {
    ...catalog,
    products: [...catalog.products, product],
  };
}

export function updateProductInMemory(
  catalog: MemoryCatalog,
  uuid: string,
  input: UpdateProduct,
): MemoryCatalog {
  const current = catalog.products.find((product) => product.uuid === uuid);

  if (!current) {
    throw new CatalogMemoryError(PRODUCT_NOT_FOUND_MESSAGE);
  }

  const nextSku = input.sku ?? current.sku;
  const nextCategoryUuid = input.category_uuid ?? current.category.uuid;
  const category = findCategory(catalog.categories, nextCategoryUuid);
  assertUniqueSku(catalog.products, nextSku, uuid);

  const updated = toProduct(
    current.uuid,
    {
      name: input.name ?? current.name,
      sku: nextSku,
      category_uuid: category.uuid,
      cost: input.cost ?? current.cost,
      sale_price: input.sale_price ?? current.sale_price,
      target_margin: input.target_margin ?? current.target_margin,
    },
    category,
    current.created_at,
    new Date().toISOString(),
  );

  return {
    ...catalog,
    products: catalog.products.map((product) =>
      product.uuid === uuid ? updated : product,
    ),
  };
}

export function deleteProductInMemory(
  catalog: MemoryCatalog,
  uuid: string,
): MemoryCatalog {
  const exists = catalog.products.some((product) => product.uuid === uuid);

  if (!exists) {
    throw new CatalogMemoryError(PRODUCT_NOT_FOUND_MESSAGE);
  }

  return {
    ...catalog,
    products: catalog.products.filter((product) => product.uuid !== uuid),
  };
}
