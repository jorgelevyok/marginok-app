import { useState } from "react";
import type { Product } from "../../api/contracts";
import { Button, Modal } from "../../components/ui";
import { formatMoney, formatPercent } from "../../lib/format";
import type { SimulationViewModel } from "./simulation";
import styles from "./Simulator.module.css";

export type ApplyMode = "cost" | "cost-and-price";

interface ApplySimulationDialogProps {
  open: boolean;
  product: Product;
  simulation: SimulationViewModel;
  applying: boolean;
  onCancel: () => void;
  onConfirm: (mode: ApplyMode, saveMargin: boolean) => void;
}

export function ApplySimulationDialog({
  open,
  product,
  simulation,
  applying,
  onCancel,
  onConfirm,
}: ApplySimulationDialogProps) {
  const [mode, setMode] = useState<ApplyMode>("cost");
  const [saveMargin, setSaveMargin] = useState(false);
  const marginChanged = simulation.targetMargin !== product.target_margin;
  const canApplySuggested = simulation.suggestedPrice !== null;

  return (
    <Modal
      open={open}
      title="Aplicar nuevos valores"
      closeBlocked={applying}
      initialFocus="cancel"
      onClose={onCancel}
      footer={
        <>
          <Button
            variant="secondary"
            onClick={onCancel}
            disabled={applying}
            data-initial-focus=""
          >
            Cancelar
          </Button>
          <Button
            onClick={() => onConfirm(mode, saveMargin)}
            loading={applying}
            disabled={applying || (mode === "cost-and-price" && !canApplySuggested)}
          >
            Aplicar nuevos valores
          </Button>
        </>
      }
    >
      <div className={styles.applyBody}>
        <p>
          Vas a guardar los valores confirmados de {product.name} en el servidor.
        </p>
        <dl className={styles.applyGrid}>
          <div>
            <dt>Costo</dt>
            <dd>
              {formatMoney(product.cost)} → {formatMoney(simulation.adjustedCost)}
            </dd>
          </div>
          <div>
            <dt>Precio de venta</dt>
            <dd>
              {formatMoney(product.sale_price)} →{" "}
              {mode === "cost-and-price"
                ? formatMoney(simulation.suggestedPrice)
                : formatMoney(product.sale_price)}
            </dd>
          </div>
          <div>
            <dt>Margen deseado</dt>
            <dd>
              {formatPercent(product.target_margin)} →{" "}
              {formatPercent(simulation.targetMargin)}
            </dd>
          </div>
        </dl>
        <fieldset className={styles.choices}>
          <legend>Qué valores querés actualizar</legend>
          <label>
            <input
              type="radio"
              name="apply-mode"
              checked={mode === "cost"}
              onChange={() => setMode("cost")}
              disabled={applying}
            />
            Actualizar solamente el costo
          </label>
          <label>
            <input
              type="radio"
              name="apply-mode"
              checked={mode === "cost-and-price"}
              onChange={() => setMode("cost-and-price")}
              disabled={applying || !canApplySuggested}
            />
            Actualizar el costo y el precio sugerido
          </label>
        </fieldset>
        {marginChanged ? (
          <label className={styles.marginChoice}>
            <input
              type="checkbox"
              checked={saveMargin}
              onChange={(event) => setSaveMargin(event.target.checked)}
              disabled={applying}
            />
            Guardar también el margen deseado ({formatPercent(product.target_margin)}{" "}
            → {formatPercent(simulation.targetMargin)})
          </label>
        ) : null}
      </div>
    </Modal>
  );
}
