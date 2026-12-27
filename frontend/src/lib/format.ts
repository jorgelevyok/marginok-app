const moneyFormatter = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const decimalFormatter = new Intl.NumberFormat("es-AR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const UNDEFINED_VALUE = "—";

function parseFiniteNumber(value: string): number | null {
  const amount = Number(value);

  if (!Number.isFinite(amount)) {
    return null;
  }

  return amount;
}

export function formatMoney(value: string | null): string {
  if (value === null) {
    return UNDEFINED_VALUE;
  }

  const amount = parseFiniteNumber(value);

  if (amount === null) {
    return UNDEFINED_VALUE;
  }

  return moneyFormatter.format(amount);
}

export function formatPercent(value: string | null): string {
  if (value === null) {
    return "Indefinido";
  }

  const amount = parseFiniteNumber(value);

  if (amount === null) {
    return "Indefinido";
  }

  return `${decimalFormatter.format(amount)} %`;
}

export function formatDecimal(value: string | null): string {
  if (value === null) {
    return UNDEFINED_VALUE;
  }

  const amount = parseFiniteNumber(value);

  if (amount === null) {
    return UNDEFINED_VALUE;
  }

  return decimalFormatter.format(amount);
}
