import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CATEGORY_FIXTURES, PRODUCT_FIXTURES } from "../fixtures/catalog";
import { DashboardView } from "../features/dashboard/DashboardView";
import { buildDashboardMetrics } from "../features/dashboard/dashboard-metrics";
import { formatPercent } from "../lib/format";
import { renderWithRouter } from "../test/render";

describe("DashboardView", () => {
  it("renders the main indicators and review list", () => {
    const metrics = buildDashboardMetrics(PRODUCT_FIXTURES);

    renderWithRouter(
      <DashboardView
        catalog={{
          status: "success",
          products: PRODUCT_FIXTURES,
          categories: CATEGORY_FIXTURES,
        }}
        onRetry={() => undefined}
      />,
    );

    expect(screen.getByRole("heading", { name: "Resumen" })).toBeInTheDocument();
    const indicators = screen.getByRole("region", {
      name: "Indicadores principales",
    });
    expect(indicators).toHaveTextContent(String(metrics.totalProducts));
    expect(indicators).toHaveTextContent(formatPercent(metrics.averageMargin));
    expect(indicators).toHaveTextContent(String(metrics.belowTargetCount));
    expect(indicators.textContent).toContain("1.030,30");
    expect(
      screen.getByText(/No representan ventas ni la ganancia real del comercio/),
    ).toBeInTheDocument();
    expect(screen.getByText("Carne picada común por kg")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ir a productos" })).toHaveAttribute(
      "href",
      "/products",
    );
  });
});
