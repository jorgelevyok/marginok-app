import { describe, expect, it } from "vitest";
import { CATEGORY_FIXTURES, PRODUCT_FIXTURES } from "../../fixtures/catalog";
import {
  CatalogMemoryError,
  DUPLICATE_SKU_MESSAGE,
  createMemoryCatalog,
  createProductInMemory,
  deleteProductInMemory,
  updateProductInMemory,
} from "./catalog-memory";

const catalog = createMemoryCatalog({
  products: [...PRODUCT_FIXTURES],
  categories: [...CATEGORY_FIXTURES],
});

describe("catalog-memory", () => {
  it("creates a product with a public UUID and recalculated metrics", () => {
    const next = createProductInMemory(catalog, {
      name: "Galletitas de agua",
      sku: "ALM-GAL-AGUA-TEST",
      category_uuid: CATEGORY_FIXTURES[0].uuid,
      cost: "100.00",
      sale_price: "150.00",
      target_margin: "25.00",
    });

    const created = next.products.at(-1);
    expect(created?.uuid).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
    expect(created?.profit).toBe("50.00");
    expect(next.products).toHaveLength(PRODUCT_FIXTURES.length + 1);
  });

  it("rejects a duplicated SKU", () => {
    expect(() =>
      createProductInMemory(catalog, {
        name: "Yerba duplicada",
        sku: "ALM-YER-PLAY-1KG",
        category_uuid: CATEGORY_FIXTURES[0].uuid,
        cost: "100.00",
        sale_price: "150.00",
        target_margin: "25.00",
      }),
    ).toThrow(new CatalogMemoryError(DUPLICATE_SKU_MESSAGE));
  });

  it("updates only the requested product and deletes by UUID", () => {
    const current = PRODUCT_FIXTURES[0];
    const updated = updateProductInMemory(catalog, current.uuid, {
      sale_price: "4100.00",
    });
    const product = updated.products.find((item) => item.uuid === current.uuid);

    expect(product?.sale_price).toBe("4100.00");
    expect(product?.uuid).toBe(current.uuid);

    const removed = deleteProductInMemory(updated, current.uuid);
    expect(removed.products.some((item) => item.uuid === current.uuid)).toBe(
      false,
    );
  });
});
