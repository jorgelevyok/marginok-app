import { calculateCostSimulation } from "@marginok/shared";
import { describe, expect, it } from "vitest";
import { PRODUCT_FIXTURES } from "../../fixtures/catalog";
import { buildSimulationView, parseSimulationValues } from "./simulation";

const PLAYADITO = PRODUCT_FIXTURES[0];
const HARINA = PRODUCT_FIXTURES.find(
  (product) => product.sku === "ALM-HAR-CAN-1KG",
);
const CARNE = PRODUCT_FIXTURES.find(
  (product) => product.sku === "FIA-CAR-PIC-KG",
);

describe("simulation view model", () => {
  it("keeps monetary precision for a 10% increase", () => {
    const expected = calculateCostSimulation({
      cost: PLAYADITO.cost,
      salePrice: PLAYADITO.sale_price,
      targetMargin: PLAYADITO.target_margin,
      inflationPercentage: "10.00",
    });
    const view = buildSimulationView(PLAYADITO, {
      inflation_percentage: "10.00",
    });

    expect(view.adjustedCost).toBe(expected.adjusted_cost);
    expect(view.suggestedPrice).toBe(expected.suggested_price);
    expect(view.resultingMargin).toBe(expected.resulting_margin);
  });

  it("reports a negative resulting margin", () => {
    if (!CARNE) {
      throw new Error("Falta el fixture de carne picada");
    }

    const view = buildSimulationView(CARNE, {
      inflation_percentage: "10.00",
    });

    expect(Number(view.resultingMargin)).toBeLessThan(0);
    expect(view.alerts.some((alert) => alert.text.includes("pérdidas"))).toBe(
      true,
    );
  });

  it("handles undefined margins when the sale price is zero", () => {
    if (!HARINA) {
      throw new Error("Falta el fixture de harina");
    }

    const view = buildSimulationView(HARINA, {
      inflation_percentage: "10.00",
    });

    expect(view.currentMargin).toBeNull();
    expect(view.resultingMargin).toBeNull();
    expect(view.priceVariationPercent).toBeNull();
  });

  it("rejects empty percentages without converting them to zero", () => {
    const result = parseSimulationValues({
      inflation_percentage: "",
      target_margin: "28.00",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe(
        "El porcentaje de inflación es obligatorio",
      );
    }
  });

  it("rejects invalid percentages and margins with shared messages", () => {
    const negative = parseSimulationValues({
      inflation_percentage: "-5",
      target_margin: "28.00",
    });
    const invalidMargin = parseSimulationValues({
      inflation_percentage: "10",
      target_margin: "100",
    });

    expect(negative.success).toBe(false);
    expect(invalidMargin.success).toBe(false);
    if (!negative.success) {
      expect(negative.error.issues[0]?.message).toBe(
        "El porcentaje de inflación no puede ser negativo",
      );
    }
    if (!invalidMargin.success) {
      expect(
        invalidMargin.error.issues.find((issue) => issue.path[0] === "target_margin")
          ?.message,
      ).toBe(
        "El margen deseado debe ser mayor o igual a 0 y menor a 100, con hasta 2 decimales",
      );
    }
  });
});
