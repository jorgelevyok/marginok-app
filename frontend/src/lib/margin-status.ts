import type { Product } from "../api/contracts";

export type MarginStatus = "meets" | "below" | "negative" | "undefined";

export type MarginStatusFilter = "all" | MarginStatus;

export const MARGIN_STATUS_LABELS: Record<MarginStatus, string> = {
  meets: "Cumple el objetivo",
  below: "Por debajo del objetivo",
  negative: "Margen negativo",
  undefined: "Margen indefinido",
};

export function getMarginStatus(
  currentMargin: string | null,
  targetMargin: string,
): MarginStatus {
  if (currentMargin === null) {
    return "undefined";
  }

  const current = Number(currentMargin);
  const target = Number(targetMargin);

  if (!Number.isFinite(current) || !Number.isFinite(target)) {
    return "undefined";
  }

  if (current < 0) {
    return "negative";
  }

  if (current < target) {
    return "below";
  }

  return "meets";
}

export function getProductMarginStatus(product: Product): MarginStatus {
  return getMarginStatus(product.current_margin, product.target_margin);
}

export function needsReview(product: Product): boolean {
  return getProductMarginStatus(product) !== "meets";
}
