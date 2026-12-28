import { formatMoney, formatPercent } from "../../lib/format";
import styles from "./Simulator.module.css";

interface FinancialMetricProps {
  label: string;
  value: string | null;
  kind?: "money" | "percent";
  featured?: boolean;
}

export function FinancialMetric({
  label,
  value,
  kind = "money",
  featured = false,
}: FinancialMetricProps) {
  const display =
    kind === "percent" ? formatPercent(value) : formatMoney(value);
  const negative = value !== null && Number(value) < 0;

  return (
    <div className={featured ? styles.suggested : styles.metric}>
      <dt>{label}</dt>
      <dd className={negative ? styles.negative : undefined}>{display}</dd>
    </div>
  );
}
