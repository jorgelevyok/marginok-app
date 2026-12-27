import { describe, expect, it } from "vitest";
import { PRODUCT_FIXTURES } from "../../fixtures/catalog";
import {
  buildDashboardMetrics,
  buildMarginDistribution,
  getReviewProducts,
} from "./dashboard-metrics";

describe("dashboard metrics", () => {
  it("excludes undefined margins from the average and counts products below target", () => {
    const metrics = buildDashboardMetrics(PRODUCT_FIXTURES);
    const definedMargins = PRODUCT_FIXTURES.filter(
      (product) => product.current_margin !== null,
    );

    expect(metrics.totalProducts).toBe(PRODUCT_FIXTURES.length);
    expect(metrics.averageMargin).not.toBeNull();
    expect(definedMargins.length).toBe(PRODUCT_FIXTURES.length - 1);
    expect(metrics.belowTargetCount).toBeGreaterThan(0);
    expect(metrics.averageProfit).not.toBeNull();
  });

  it("builds the margin distribution and review list", () => {
    const distribution = buildMarginDistribution(PRODUCT_FIXTURES);
    const review = getReviewProducts(PRODUCT_FIXTURES);

    expect(distribution.find((item) => item.status === "undefined")?.count).toBe(
      1,
    );
    expect(distribution.find((item) => item.status === "negative")?.count).toBe(
      1,
    );
    expect(review.some((product) => product.sku === "FIA-CAR-PIC-KG")).toBe(true);
    expect(review.some((product) => product.sku === "ALM-HAR-CAN-1KG")).toBe(
      true,
    );
  });
});
