import { Decimal } from 'decimal.js';

export type DecimalInput = string | number;

export class CalculationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CalculationError';
  }
}

export function toDecimal(value: DecimalInput, invalidMessage: string): Decimal {
  if (typeof value === 'number' && !Number.isFinite(value)) {
    throw new CalculationError(invalidMessage);
  }

  if (typeof value === 'string' && value.trim().length === 0) {
    throw new CalculationError(invalidMessage);
  }

  try {
    const decimal = new Decimal(typeof value === 'string' ? value.trim() : value);

    if (!decimal.isFinite()) {
      throw new CalculationError(invalidMessage);
    }

    return decimal;
  } catch (error) {
    if (error instanceof CalculationError) {
      throw error;
    }

    throw new CalculationError(invalidMessage);
  }
}

export function requireNonNegativeMoney(
  value: DecimalInput,
  label: string,
): Decimal {
  const decimal = toDecimal(value, `${label} debe ser un número válido`);

  if (decimal.isNegative()) {
    throw new CalculationError(`${label} no puede ser negativo`);
  }

  return decimal;
}

export function requireTargetMargin(value: DecimalInput): Decimal {
  const decimal = toDecimal(value, 'El margen deseado debe ser un número válido');

  if (decimal.isNegative() || decimal.greaterThanOrEqualTo(100)) {
    throw new CalculationError(
      'El margen deseado debe ser mayor o igual a 0 y menor a 100',
    );
  }

  return decimal;
}

export function requireNonNegativePercentage(
  value: DecimalInput,
  label: string,
): Decimal {
  const decimal = toDecimal(value, `${label} debe ser un número válido`);

  if (decimal.isNegative()) {
    throw new CalculationError(`${label} no puede ser negativo`);
  }

  return decimal;
}

export function roundMoney(value: Decimal): string {
  return value.toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toFixed(2);
}

export function ceilMoney(value: Decimal): string {
  return value.toDecimalPlaces(2, Decimal.ROUND_CEIL).toFixed(2);
}

export function roundPercentage(value: Decimal): string {
  return value.toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toFixed(2);
}

export function isZero(value: Decimal): boolean {
  return value.isZero();
}
