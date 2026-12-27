import type { Category, Product } from "../../api/contracts";
import { CATEGORY_FIXTURES, PRODUCT_FIXTURES } from "../../fixtures/catalog";

export type CatalogSnapshot = {
  products: readonly Product[];
  categories: readonly Category[];
};

export function getFixtureCatalog(): CatalogSnapshot {
  return {
    products: PRODUCT_FIXTURES,
    categories: CATEGORY_FIXTURES,
  };
}
