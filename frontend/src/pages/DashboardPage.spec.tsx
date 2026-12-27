import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PRODUCT_FIXTURES } from "../fixtures/catalog";
import { DashboardPage } from "./DashboardPage";
import { buildDashboardMetrics } from "../features/dashboard/dashboard-metrics";
import { formatPercent } from "../lib/format";
import { installNetworkFailure } from "../test/mock-api";
import { renderWithRouter } from "../test/render";

describe("DashboardView", () => {
  it("renders the main indicators and review list", async () => {
    const metrics = buildDashboardMetrics(PRODUCT_FIXTURES);

    renderWithRouter(<DashboardPage />, "/dashboard");

    expect(await screen.findByRole("heading", { name: "Resumen" })).toBeInTheDocument();
    const indicators = await screen.findByRole("region", {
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

  it("shows a connection error instead of hardcoded indicators", async () => {
    installNetworkFailure();
    renderWithRouter(<DashboardPage />, "/dashboard");

    expect(await screen.findByText("No se pudo cargar el resumen")).toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: "Indicadores principales" }),
    ).not.toBeInTheDocument();
  });
});
