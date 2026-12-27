import { describe, expect, it } from "vitest";
import { PRODUCT_FIXTURES } from "../../fixtures/catalog";
import {
  DEFAULT_PRODUCT_QUERY,
  filterProducts,
  queryProducts,
} from "./query-products";

describe("filterProducts", () => {
  it("searches by name and SKU", () => {
    const byName = filterProducts(PRODUCT_FIXTURES, {
      ...DEFAULT_PRODUCT_QUERY,
      search: "playadito",
    });
    const bySku = filterProducts(PRODUCT_FIXTURES, {
      ...DEFAULT_PRODUCT_QUERY,
      search: "ALM-YER-PLAY-1KG",
    });

    expect(byName).toHaveLength(1);
    expect(byName[0]?.name).toBe("Yerba mate Playadito 1 kg");
    expect(bySku[0]?.sku).toBe("ALM-YER-PLAY-1KG");
  });

  it("filters by category and margin status", () => {
    const dairy = filterProducts(PRODUCT_FIXTURES, {
      ...DEFAULT_PRODUCT_QUERY,
      categoryUuid: "11111111-1111-4111-8111-111111111102",
    });
    const negative = filterProducts(PRODUCT_FIXTURES, {
      ...DEFAULT_PRODUCT_QUERY,
      marginStatus: "negative",
    });
    const undefinedMargin = filterProducts(PRODUCT_FIXTURES, {
      ...DEFAULT_PRODUCT_QUERY,
      marginStatus: "undefined",
    });

    expect(dairy.every((product) => product.category.name === "Lácteos")).toBe(
      true,
    );
    expect(negative.map((product) => product.sku)).toEqual(["FIA-CAR-PIC-KG"]);
    expect(undefinedMargin.map((product) => product.sku)).toEqual([
      "ALM-HAR-CAN-1KG",
    ]);
  });

  it("sorts by cost descending", () => {
    const sorted = filterProducts(PRODUCT_FIXTURES, {
      ...DEFAULT_PRODUCT_QUERY,
      sortBy: "cost",
      sortOrder: "desc",
    });

    expect(Number(sorted[0]?.cost)).toBeGreaterThan(Number(sorted[1]?.cost));
  });
});

describe("queryProducts", () => {
  it("paginates results with backend-compatible metadata", () => {
    const page = queryProducts(PRODUCT_FIXTURES, {
      ...DEFAULT_PRODUCT_QUERY,
      page: 2,
      limit: 10,
    });

    expect(page.data).toHaveLength(10);
    expect(page.meta).toEqual({
      page: 2,
      limit: 10,
      total: PRODUCT_FIXTURES.length,
      totalPages: 3,
    });
  });
});
