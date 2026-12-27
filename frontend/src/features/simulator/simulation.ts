import {
  calculateCostSimulation,
  calculateCurrentMargin,
  calculateMarkup,
  calculateProfit,
  simulateProductSchema,
  type SimulateProduct,
} from "@marginok/shared";
import type { Product } from "../../api/contracts";
import { getMarginStatus } from "../../lib/margin-status";

export type SimulationFormValues = {
  inflation_percentage: string;
  target_margin: string;
};

export type SimulationAlert = {
  tone: "warning" | "danger";
  text: string;
};

export type SimulationScenario = {
  cost: string;
  salePrice: string;
  profit: string | null;
  margin: string | null;
};

export type SimulationViewModel = {
  originalCost: string;
  adjustedCost: string;
  currentSalePrice: string;
  suggestedPrice: string | null;
  currentProfit: string;
  profitKeepingPrice: string;
  profitWithSuggested: string | null;
  currentMargin: string | null;
  resultingMargin: string | null;
  suggestedMargin: string | null;
  targetMargin: string;
  priceDifference: string | null;
  priceVariationPercent: string | null;
  scenarios: {
    current: SimulationScenario;
    keepPrice: SimulationScenario;
    suggestedPrice: SimulationScenario;
  };
  alerts: SimulationAlert[];
};

export const EMPTY_SIMULATION_VALUES: SimulationFormValues = {
  inflation_percentage: "",
  target_margin: "",
};

export function parseSimulationValues(values: SimulationFormValues) {
  return simulateProductSchema.safeParse(values);
}

export function buildSimulationView(
  product: Product,
  input: SimulateProduct,
): SimulationViewModel {
  const targetMargin = input.target_margin ?? product.target_margin;
  const simulation = calculateCostSimulation({
    cost: product.cost,
    salePrice: product.sale_price,
    targetMargin,
    inflationPercentage: input.inflation_percentage,
  });

  const currentProfit = calculateProfit(product.sale_price, product.cost);
  const currentMargin = calculateCurrentMargin(product.sale_price, product.cost);
  const profitKeepingPrice = calculateProfit(
    simulation.current_sale_price,
    simulation.adjusted_cost,
  );
  const profitWithSuggested =
    simulation.suggested_price === null
      ? null
      : calculateProfit(simulation.suggested_price, simulation.adjusted_cost);
  const suggestedMargin =
    simulation.suggested_price === null
      ? null
      : calculateCurrentMargin(
          simulation.suggested_price,
          simulation.adjusted_cost,
        );
  const priceVariationPercent =
    simulation.suggested_price === null
      ? null
      : calculateMarkup(simulation.suggested_price, simulation.current_sale_price);

  const alerts: SimulationAlert[] = [];
  const resultingStatus = getMarginStatus(
    simulation.resulting_margin,
    simulation.target_margin,
  );

  if (simulation.resulting_margin === null) {
    alerts.push({
      tone: "warning",
      text: "El margen resultante es indefinido porque el precio de venta actual es cero.",
    });
  } else if (Number(simulation.resulting_margin) < 0) {
    alerts.push({
      tone: "danger",
      text: "Si mantenés el precio actual, el producto genera pérdidas con el costo actualizado.",
    });
  } else if (resultingStatus === "below") {
    alerts.push({
      tone: "warning",
      text: "Si mantenés el precio actual, el margen queda por debajo del objetivo.",
    });
  }

  if (
    simulation.price_difference !== null &&
    Number(simulation.price_difference) < 0
  ) {
    alerts.push({
      tone: "warning",
      text: "El precio sugerido implica una reducción respecto del precio de venta actual.",
    });
  }

  return {
    originalCost: simulation.original_cost,
    adjustedCost: simulation.adjusted_cost,
    currentSalePrice: simulation.current_sale_price,
    suggestedPrice: simulation.suggested_price,
    currentProfit,
    profitKeepingPrice,
    profitWithSuggested,
    currentMargin,
    resultingMargin: simulation.resulting_margin,
    suggestedMargin,
    targetMargin: simulation.target_margin,
    priceDifference: simulation.price_difference,
    priceVariationPercent,
    scenarios: {
      current: {
        cost: simulation.original_cost,
        salePrice: simulation.current_sale_price,
        profit: currentProfit,
        margin: currentMargin,
      },
      keepPrice: {
        cost: simulation.adjusted_cost,
        salePrice: simulation.current_sale_price,
        profit: profitKeepingPrice,
        margin: simulation.resulting_margin,
      },
      suggestedPrice: {
        cost: simulation.adjusted_cost,
        salePrice: simulation.suggested_price ?? simulation.current_sale_price,
        profit: profitWithSuggested,
        margin: suggestedMargin,
      },
    },
    alerts,
  };
}

export function filterProducts(
  products: readonly Product[],
  search: string,
): Product[] {
  const query = search.trim().toLocaleLowerCase("es");

  if (query.length === 0) {
    return [...products];
  }

  return products.filter((product) => {
    const name = product.name.toLocaleLowerCase("es");
    const sku = product.sku.toLocaleLowerCase("es");
    return name.includes(query) || sku.includes(query);
  });
}
