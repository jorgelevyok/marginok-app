import { formatMoney, formatPercent } from "../../lib/format";
import type { SimulationScenario, SimulationViewModel } from "./simulation";
import styles from "./Simulator.module.css";

const SCENARIO_LABELS = {
  current: "Situación actual",
  keepPrice: "Aumento sin cambiar el precio",
  suggestedPrice: "Aumento con precio sugerido",
} as const;

interface FinancialComparisonProps {
  simulation: SimulationViewModel | null;
}

function barWidth(value: string | null, max: number): string {
  if (value === null) {
    return "0%";
  }

  const amount = Math.abs(Number(value));
  if (!Number.isFinite(amount) || max <= 0) {
    return "0%";
  }

  return `${Math.min(100, (amount / max) * 100)}%`;
}

function maxAbs(values: Array<string | null>): number {
  return Math.max(
    ...values.map((value) => (value === null ? 0 : Math.abs(Number(value)))),
    0,
  );
}

function ScenarioCard({
  title,
  scenario,
}: {
  title: string;
  scenario: SimulationScenario;
}) {
  return (
    <article className={styles.scenario}>
      <h3>{title}</h3>
      <dl>
        <div>
          <dt>Costo</dt>
          <dd>{formatMoney(scenario.cost)}</dd>
        </div>
        <div>
          <dt>Precio de venta</dt>
          <dd>{formatMoney(scenario.salePrice)}</dd>
        </div>
        <div>
          <dt>Ganancia bruta</dt>
          <dd>{formatMoney(scenario.profit)}</dd>
        </div>
        <div>
          <dt>Margen de ganancia</dt>
          <dd>{formatPercent(scenario.margin)}</dd>
        </div>
      </dl>
    </article>
  );
}

function ComparisonBars({
  title,
  values,
  kind,
}: {
  title: string;
  values: Array<{ label: string; value: string | null }>;
  kind: "money" | "percent";
}) {
  const max = maxAbs(values.map((item) => item.value));

  return (
    <div className={styles.chart}>
      <h3>{title}</h3>
      <ul>
        {values.map((item) => {
          const display =
            kind === "percent"
              ? formatPercent(item.value)
              : formatMoney(item.value);
          const negative = item.value !== null && Number(item.value) < 0;

          return (
            <li key={item.label}>
              <div className={styles.barLabel}>
                <span>{item.label}</span>
                <span>{display}</span>
              </div>
              <div className={styles.track} aria-hidden="true">
                <div
                  className={negative ? styles.barNegative : styles.bar}
                  style={{ width: barWidth(item.value, max) }}
                />
              </div>
              {negative ? (
                <p className={styles.note}>Valor negativo: {display}</p>
              ) : null}
              {item.value === null ? (
                <p className={styles.note}>Métrica indefinida</p>
              ) : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function FinancialComparison({ simulation }: FinancialComparisonProps) {
  if (!simulation) {
    return null;
  }

  const scenarios = [
    { key: "current" as const, scenario: simulation.scenarios.current },
    { key: "keepPrice" as const, scenario: simulation.scenarios.keepPrice },
    {
      key: "suggestedPrice" as const,
      scenario: simulation.scenarios.suggestedPrice,
    },
  ];

  return (
    <div className={styles.comparison}>
      <div className={styles.scenarioGrid}>
        {scenarios.map(({ key, scenario }) => (
          <ScenarioCard
            key={key}
            title={SCENARIO_LABELS[key]}
            scenario={scenario}
          />
        ))}
      </div>
      <ComparisonBars
        title="Comparación de costos"
        kind="money"
        values={scenarios.map(({ key, scenario }) => ({
          label: SCENARIO_LABELS[key],
          value: scenario.cost,
        }))}
      />
      <ComparisonBars
        title="Comparación de precios"
        kind="money"
        values={scenarios.map(({ key, scenario }) => ({
          label: SCENARIO_LABELS[key],
          value: scenario.salePrice,
        }))}
      />
      <ComparisonBars
        title="Comparación de márgenes"
        kind="percent"
        values={scenarios.map(({ key, scenario }) => ({
          label: SCENARIO_LABELS[key],
          value: scenario.margin,
        }))}
      />
    </div>
  );
}
