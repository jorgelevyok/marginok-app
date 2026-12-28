import { FinancialMetric } from "./FinancialMetric";
import type { SimulationViewModel } from "./simulation";
import styles from "./Simulator.module.css";

interface SimulationResultsProps {
  simulation: SimulationViewModel | null;
  invalid: boolean;
}

export function SimulationResults({
  simulation,
  invalid,
}: SimulationResultsProps) {
  if (invalid) {
    return (
      <p className={styles.note} role="status">
        Corregí los parámetros para calcular la simulación.
      </p>
    );
  }

  if (!simulation) {
    return (
      <p className={styles.note} role="status">
        Ingresá un porcentaje de aumento para ver los resultados.
      </p>
    );
  }

  return (
    <div className={styles.results}>
      <dl className={styles.metrics}>
        <FinancialMetric label="Costo original" value={simulation.originalCost} />
        <FinancialMetric label="Costo actualizado" value={simulation.adjustedCost} />
        <FinancialMetric
          label="Precio de venta actual"
          value={simulation.currentSalePrice}
        />
        <FinancialMetric
          label="Precio de venta sugerido"
          value={simulation.suggestedPrice}
          featured
        />
        <FinancialMetric
          label="Ganancia bruta actual"
          value={simulation.currentProfit}
        />
        <FinancialMetric
          label="Ganancia bruta si se mantiene el precio"
          value={simulation.profitKeepingPrice}
        />
        <FinancialMetric
          label="Ganancia bruta con el precio sugerido"
          value={simulation.profitWithSuggested}
        />
        <FinancialMetric
          label="Margen actual"
          value={simulation.currentMargin}
          kind="percent"
        />
        <FinancialMetric
          label="Margen resultante sin modificar el precio"
          value={simulation.resultingMargin}
          kind="percent"
        />
        <FinancialMetric
          label="Margen deseado"
          value={simulation.targetMargin}
          kind="percent"
        />
        <FinancialMetric
          label="Diferencia entre el precio actual y el sugerido"
          value={simulation.priceDifference}
        />
        <FinancialMetric
          label="Variación porcentual del precio de venta"
          value={simulation.priceVariationPercent}
          kind="percent"
        />
      </dl>
      {simulation.alerts.length > 0 ? (
        <ul className={styles.alerts}>
          {simulation.alerts.map((alert) => (
            <li
              key={alert.text}
              className={alert.tone === "danger" ? styles.alertDanger : styles.alertWarning}
              role="status"
            >
              <strong>{alert.tone === "danger" ? "Alerta" : "Advertencia"}:</strong>{" "}
              {alert.text}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
