import {
  ceilMoney,
  isZero,
  requireNonNegativeMoney,
  requireNonNegativePercentage,
  requireTargetMargin,
  roundMoney,
  roundPercentage,
  type DecimalInput,
} from './decimal.js';

export type ProductMetricsInput = {
  cost: DecimalInput;
  salePrice: DecimalInput;
  targetMargin: DecimalInput;
};

export type ProductMetrics = {
  profit: string;
  current_margin: string | null;
  suggested_price: string | null;
  markup: string | null;
  price_difference: string | null;
};

export type CostSimulationInput = {
  cost: DecimalInput;
  salePrice: DecimalInput;
  targetMargin: DecimalInput;
  inflationPercentage: DecimalInput;
};

export type CostSimulationResult = {
  original_cost: string;
  adjusted_cost: string;
  current_sale_price: string;
  suggested_price: string | null;
  target_margin: string;
  price_difference: string | null;
  resulting_margin: string | null;
};

export function calculateProfit(
  salePrice: DecimalInput,
  cost: DecimalInput,
): string {
  const sale = requireNonNegativeMoney(salePrice, 'El precio de venta');
  const productCost = requireNonNegativeMoney(cost, 'El costo');

  return roundMoney(sale.minus(productCost));
}

export function calculateCurrentMargin(
  salePrice: DecimalInput,
  cost: DecimalInput,
): string | null {
  const sale = requireNonNegativeMoney(salePrice, 'El precio de venta');
  const productCost = requireNonNegativeMoney(cost, 'El costo');

  if (isZero(sale)) {
    return null;
  }

  return roundPercentage(sale.minus(productCost).dividedBy(sale).times(100));
}

export function calculateSuggestedPrice(
  cost: DecimalInput,
  targetMargin: DecimalInput,
): string | null {
  const productCost = requireNonNegativeMoney(cost, 'El costo');
  const margin = requireTargetMargin(targetMargin);
  const denominator = newMinusMargin(margin);

  if (isZero(denominator)) {
    return null;
  }

  return ceilMoney(productCost.dividedBy(denominator));
}

export function calculateMarkup(
  salePrice: DecimalInput,
  cost: DecimalInput,
): string | null {
  const sale = requireNonNegativeMoney(salePrice, 'El precio de venta');
  const productCost = requireNonNegativeMoney(cost, 'El costo');

  if (isZero(productCost)) {
    return null;
  }

  return roundPercentage(sale.minus(productCost).dividedBy(productCost).times(100));
}

export function calculateAdjustedCost(
  cost: DecimalInput,
  increasePercentage: DecimalInput,
): string {
  const productCost = requireNonNegativeMoney(cost, 'El costo');
  const increase = requireNonNegativePercentage(
    increasePercentage,
    'El porcentaje de aumento',
  );

  return roundMoney(productCost.times(increase.dividedBy(100).plus(1)));
}

export function calculatePriceDifference(
  suggestedPrice: DecimalInput | null,
  currentPrice: DecimalInput,
): string | null {
  if (suggestedPrice === null) {
    return null;
  }

  const suggested = requireNonNegativeMoney(suggestedPrice, 'El precio sugerido');
  const current = requireNonNegativeMoney(currentPrice, 'El precio de venta');

  return roundMoney(suggested.minus(current));
}

export function calculateProductMetrics(
  input: ProductMetricsInput,
): ProductMetrics {
  const suggestedPrice = calculateSuggestedPrice(input.cost, input.targetMargin);

  return {
    profit: calculateProfit(input.salePrice, input.cost),
    current_margin: calculateCurrentMargin(input.salePrice, input.cost),
    suggested_price: suggestedPrice,
    markup: calculateMarkup(input.salePrice, input.cost),
    price_difference: calculatePriceDifference(suggestedPrice, input.salePrice),
  };
}

export function calculateCostSimulation(
  input: CostSimulationInput,
): CostSimulationResult {
  const originalCost = requireNonNegativeMoney(input.cost, 'El costo');
  const salePrice = requireNonNegativeMoney(input.salePrice, 'El precio de venta');
  const targetMargin = requireTargetMargin(input.targetMargin);
  const adjustedCost = calculateAdjustedCost(
    originalCost.toFixed(2),
    input.inflationPercentage,
  );
  const suggestedPrice = calculateSuggestedPrice(adjustedCost, targetMargin.toFixed(2));

  return {
    original_cost: roundMoney(originalCost),
    adjusted_cost: adjustedCost,
    current_sale_price: roundMoney(salePrice),
    suggested_price: suggestedPrice,
    target_margin: roundPercentage(targetMargin),
    price_difference: calculatePriceDifference(
      suggestedPrice,
      salePrice.toFixed(2),
    ),
    resulting_margin: calculateCurrentMargin(salePrice.toFixed(2), adjustedCost),
  };
}

function newMinusMargin(margin: ReturnType<typeof requireTargetMargin>) {
  return margin.dividedBy(100).negated().plus(1);
}
