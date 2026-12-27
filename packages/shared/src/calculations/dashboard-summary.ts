import type { DashboardSummary, ProductResponse } from '../schemas/response.schema.js';
import { getMarginStatus } from './margin-status.js';

function averageDecimal(values: readonly string[]): string | null {
  if (values.length === 0) {
    return null;
  }

  const total = values.reduce((sum, value) => sum + Number(value), 0);
  return (total / values.length).toFixed(2);
}

export function buildDashboardSummary(
  products: readonly ProductResponse[],
): DashboardSummary {
  const definedMargins = products
    .map((product) => product.current_margin)
    .filter((margin): margin is string => margin !== null);

  const counts = {
    meets: 0,
    below: 0,
    negative: 0,
    undefined: 0,
  };

  const groups = new Map<
    string,
    { name: string; margins: string[]; productCount: number }
  >();

  for (const product of products) {
    const status = getMarginStatus(product.current_margin, product.target_margin);
    counts[status] += 1;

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

  return {
    total_products: products.length,
    average_margin: averageDecimal(definedMargins),
    below_target_count: counts.below + counts.negative,
    average_profit: averageDecimal(products.map((product) => product.profit)),
    distribution: (Object.keys(counts) as Array<keyof typeof counts>).map(
      (status) => ({
        status,
        count: counts[status],
      }),
    ),
    categories: [...groups.entries()]
      .map(([uuid, group]) => ({
        uuid,
        name: group.name,
        average_margin: averageDecimal(group.margins),
        product_count: group.productCount,
      }))
      .sort((left, right) => left.name.localeCompare(right.name, 'es-AR')),
    review_products: products
      .filter(
        (product) =>
          getMarginStatus(product.current_margin, product.target_margin) !==
          'meets',
      )
      .sort((left, right) => left.name.localeCompare(right.name, 'es-AR')),
  };
}
