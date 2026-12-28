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

export function formatMoney(value: string): string {
  return moneyFormatter.format(Number(value));
}

export function formatPercent(value: string): string {
  return `${decimalFormatter.format(Number(value))} %`;
}
