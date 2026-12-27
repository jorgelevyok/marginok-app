import type { Product } from "../../api/contracts";
import {
  getProductMarginStatus,
  needsReview,
  type MarginStatus,
} from "../../lib/margin-status";

export type DashboardMetrics = {
  totalProducts: number;
  averageMargin: string | null;
  belowTargetCount: number;
  averageProfit: string | null;
};

export type MarginDistributionItem = {
  status: MarginStatus;
  count: number;
};

export type CategoryMarginItem = {
  uuid: string;
  name: string;
  averageMargin: string | null;
  productCount: number;
};

function averageDecimal(values: readonly string[]): string | null {
  if (values.length === 0) {
    return null;
  }

  const total = values.reduce((sum, value) => sum + Number(value), 0);
  return (total / values.length).toFixed(2);
}

export function buildDashboardMetrics(
  products: readonly Product[],
): DashboardMetrics {
  const definedMargins = products
    .map((product) => product.current_margin)
    .filter((margin): margin is string => margin !== null);

  const belowTargetCount = products.filter((product) => {
    const status = getProductMarginStatus(product);
    return status === "below" || status === "negative";
  }).length;

  return {
    totalProducts: products.length,
    averageMargin: averageDecimal(definedMargins),
    belowTargetCount,
    averageProfit: averageDecimal(products.map((product) => product.profit)),
  };
}

export function buildMarginDistribution(
  products: readonly Product[],
): MarginDistributionItem[] {
  const counts: Record<MarginStatus, number> = {
    meets: 0,
    below: 0,
    negative: 0,
    undefined: 0,
  };

  for (const product of products) {
    counts[getProductMarginStatus(product)] += 1;
  }

  return (Object.keys(counts) as MarginStatus[]).map((status) => ({
    status,
    count: counts[status],
  }));
}

export function buildCategoryMargins(
  products: readonly Product[],
): CategoryMarginItem[] {
  const groups = new Map<
    string,
    { name: string; margins: string[]; productCount: number }
  >();

  for (const product of products) {
    const current = groups.get(product.category.uuid) ?? {
      name: product.category.name,
      margins: [],
      productCount: 0,
    };

    current.productCount += 1;

    if (product.current_margin !== null) {
      current.margins.push(product.current_margin);
    }

    groups.set(product.category.uuid, current);
  }

  return [...groups.entries()]
    .map(([uuid, group]) => ({
      uuid,
      name: group.name,
      averageMargin: averageDecimal(group.margins),
      productCount: group.productCount,
    }))
    .sort((left, right) => left.name.localeCompare(right.name, "es-AR"));
}

export function getReviewProducts(products: readonly Product[]): Product[] {
  return products
    .filter(needsReview)
    .sort((left, right) => left.name.localeCompare(right.name, "es-AR"));
}
