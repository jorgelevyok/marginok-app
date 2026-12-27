import {
  inflationPercentageSchema,
  targetMarginSchema,
} from "@marginok/shared";
import { Button, Input } from "../../components/ui";
import type { SimulationFormValues } from "./simulation";
import styles from "./Simulator.module.css";

const QUICK_PERCENTAGES = ["5", "10", "15", "20", "30"] as const;

interface SimulationFormProps {
  values: SimulationFormValues;
  showErrors?: boolean;
  onChange: (values: SimulationFormValues) => void;
  onReset: () => void;
}

function sliderValue(value: string, max: number): number {
  const amount = Number(value);
  if (!Number.isFinite(amount) || value.trim().length === 0) {
    return 0;
  }

  return Math.min(Math.max(amount, 0), max);
}

function fieldMessage(
  parse: (value: string) =>
    | { success: true }
    | { success: false; error: { issues: ReadonlyArray<{ message: string }> } },
  value: string,
): string | undefined {
  const result = parse(value);
  if (result.success) {
    return undefined;
  }

  return result.error.issues[0]?.message;
}

export function SimulationForm({
  values,
  showErrors = false,
  onChange,
  onReset,
}: SimulationFormProps) {
  const inflationError =
    values.inflation_percentage === "" && !showErrors
      ? undefined
      : fieldMessage(
          (value) => inflationPercentageSchema.safeParse(value),
          values.inflation_percentage,
        );
  const marginError = fieldMessage(
    (value) => targetMarginSchema.safeParse(value),
    values.target_margin,
  );

  const updateField = (
    field: keyof SimulationFormValues,
    value: string,
  ) => {
    onChange({
      ...values,
      [field]: value,
    });
  };

  return (
    <form className={styles.form} noValidate onSubmit={(event) => event.preventDefault()}>
      <div className={styles.fieldBlock}>
        <Input
          id="simulation-inflation"
          label="Porcentaje estimado de aumento del costo"
          inputMode="decimal"
          autoComplete="off"
          required
          value={values.inflation_percentage}
          error={inflationError}
          hint="Ingresá el aumento estimado. No es una predicción oficial de inflación."
          onChange={(event) =>
            updateField("inflation_percentage", event.target.value)
          }
        />
        <label className={styles.sliderLabel} htmlFor="inflation-slider">
          Ajuste rápido del aumento de costo
        </label>
        <input
          id="inflation-slider"
          className={styles.slider}
          type="range"
          min="0"
          max="100"
          step="0.01"
          value={sliderValue(values.inflation_percentage, 100)}
          onChange={(event) =>
            updateField("inflation_percentage", event.target.value)
          }
        />
        <div className={styles.quickActions} role="group" aria-label="Aumentos frecuentes">
          {QUICK_PERCENTAGES.map((percentage) => (
            <Button
              key={percentage}
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => updateField("inflation_percentage", percentage)}
            >
              {percentage}%
            </Button>
          ))}
        </div>
      </div>

      <div className={styles.fieldBlock}>
        <Input
          id="simulation-target-margin"
          label="Margen de ganancia deseado"
          inputMode="decimal"
          autoComplete="off"
          required
          value={values.target_margin}
          error={marginError}
          hint="Mayor o igual a 0 y menor a 100."
          onChange={(event) => updateField("target_margin", event.target.value)}
        />
        <label className={styles.sliderLabel} htmlFor="margin-slider">
          Ajuste rápido del margen deseado
        </label>
        <input
          id="margin-slider"
          className={styles.slider}
          type="range"
          min="0"
          max="99.99"
          step="0.01"
          value={sliderValue(values.target_margin, 99.99)}
          onChange={(event) => updateField("target_margin", event.target.value)}
        />
      </div>

      <Button type="button" variant="secondary" onClick={onReset}>
        Restablecer parámetros
      </Button>
    </form>
  );
}
