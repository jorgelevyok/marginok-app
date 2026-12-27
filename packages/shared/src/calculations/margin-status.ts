import type { MarginStatus } from '../schemas/product.schema.js';

export function getMarginStatus(
  currentMargin: string | null,
  targetMargin: string,
): MarginStatus {
  if (currentMargin === null) {
    return 'undefined';
  }

  const current = Number(currentMargin);
  const target = Number(targetMargin);

  if (!Number.isFinite(current) || !Number.isFinite(target)) {
    return 'undefined';
  }

  if (current < 0) {
    return 'negative';
  }

  if (current < target) {
    return 'below';
  }

  return 'meets';
}
