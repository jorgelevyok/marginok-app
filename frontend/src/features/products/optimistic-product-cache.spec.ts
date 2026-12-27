import { QueryClient } from "@tanstack/react-query";
import { calculateProductMetrics } from "@marginok/shared";
import { describe, expect, it } from "vitest";
import { queryKeys } from "../../app/query-client";
import { PRODUCT_FIXTURES } from "../../fixtures/catalog";
import {
  ALL_PRODUCTS_QUERY_KEY,
  buildOptimisticProduct,
  restoreProductCaches,
  snapshotProductCaches,
  writeProductToCaches,
} from "./optimistic-product-cache";

const YERBA = PRODUCT_FIXTURES[0];
const ACEITE = PRODUCT_FIXTURES[1];

describe("optimistic product cache", () => {
  it("recalculates derived indicators with shared financial functions", () => {
    const optimistic = buildOptimisticProduct(
      YERBA,
      { cost: "3000.00", sale_price: "4500.00", target_margin: "30.00" },
      undefined,
    );
    const metrics = calculateProductMetrics({
      cost: "3000.00",
      salePrice: "4500.00",
      targetMargin: "30.00",
    });

    expect(optimistic.profit).toBe(metrics.profit);
    expect(optimistic.current_margin).toBe(metrics.current_margin);
    expect(optimistic.suggested_price).toBe(metrics.suggested_price);
    expect(optimistic.markup).toBe(metrics.markup);
    expect(optimistic.price_difference).toBe(metrics.price_difference);
  });

  it("does not insert a product into a list page that does not already contain it", () => {
    const queryClient = new QueryClient();
    const otherPageKey = queryKeys.productList({
      sort_by: "name",
      sort_order: "asc",
      page: 2,
      limit: 10,
    });
    queryClient.setQueryData(otherPageKey, {
      data: [ACEITE],
      meta: { page: 2, limit: 10, total: 19, totalPages: 2 },
    });

    writeProductToCaches(queryClient, {
      ...YERBA,
      name: "Yerba optimista",
    });

    expect(queryClient.getQueryData(otherPageKey)).toEqual({
      data: [ACEITE],
      meta: { page: 2, limit: 10, total: 19, totalPages: 2 },
    });
  });

  it("restores only the failed product and keeps other successful updates", () => {
    const queryClient = new QueryClient();
    const listKey = queryKeys.productList({
      sort_by: "name",
      sort_order: "asc",
      page: 1,
      limit: 10,
    });
    queryClient.setQueryData(listKey, {
      data: [YERBA, ACEITE],
      meta: { page: 1, limit: 10, total: 2, totalPages: 1 },
    });
    queryClient.setQueryData(ALL_PRODUCTS_QUERY_KEY, [YERBA, ACEITE]);

    const snapshot = snapshotProductCaches(queryClient, YERBA.uuid);
    writeProductToCaches(queryClient, { ...YERBA, name: "Yerba fallida" });
    writeProductToCaches(queryClient, { ...ACEITE, name: "Aceite confirmado" });
    restoreProductCaches(queryClient, snapshot);

    const list = queryClient.getQueryData<{ data: typeof PRODUCT_FIXTURES }>(
      listKey,
    );
    expect(list?.data.find((product) => product.uuid === YERBA.uuid)?.name).toBe(
      YERBA.name,
    );
    expect(list?.data.find((product) => product.uuid === ACEITE.uuid)?.name).toBe(
      "Aceite confirmado",
    );
  });
});
