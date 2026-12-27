import { describe, expect, it } from "vitest";
import { PRODUCT_FIXTURES } from "../fixtures/catalog";
import { listProducts } from "./products-api";

describe("products api", () => {
  it("lists products through the service layer", async () => {
    const response = await listProducts({ page: 1, limit: 10 });

    expect(response.data).toHaveLength(10);
    expect(response.meta.total).toBe(PRODUCT_FIXTURES.length);
    expect(response.data[0]?.name).toBeTruthy();
  });

  it("applies search, category and margin filters on the server query", async () => {
    const byName = await listProducts({ search: "Playadito", page: 1, limit: 10 });
    const bySku = await listProducts({
      search: "FIA-CAR-PIC-KG",
      page: 1,
      limit: 10,
    });
    const undefinedMargin = await listProducts({
      margin_status: "undefined",
      page: 1,
      limit: 10,
    });

    expect(byName.data.map((product) => product.sku)).toContain("ALM-YER-PLAY-1KG");
    expect(bySku.data[0]?.name).toBe("Carne picada común por kg");
    expect(
      undefinedMargin.data.every((product) => product.current_margin === null),
    ).toBe(true);
  });

  it("returns server pagination metadata", async () => {
    const response = await listProducts({ page: 2, limit: 10 });

    expect(response.meta).toEqual({
      page: 2,
      limit: 10,
      total: PRODUCT_FIXTURES.length,
      totalPages: Math.ceil(PRODUCT_FIXTURES.length / 10),
    });
    expect(response.data).toHaveLength(10);
  });
});
