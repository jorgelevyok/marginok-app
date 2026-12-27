import { Button } from "../../components/ui";
import { formatMoney, formatPercent } from "../../lib/format";
import type { ProductMetrics } from "@marginok/shared";
import styles from "./ProductForm.module.css";

interface ProductFinancialPreviewProps {
  metrics: ProductMetrics | null;
  targetMargin: string;
  onUseSuggestedPrice: (price: string) => void;
}

export function ProductFinancialPreview({
  metrics,
  targetMargin,
  onUseSuggestedPrice,
}: ProductFinancialPreviewProps) {
  const suggestedPrice = metrics?.suggested_price ?? null;
  const currentMargin = metrics?.current_margin ?? null;
  const negativeMargin =
    currentMargin !== null && Number.isFinite(Number(currentMargin))
      ? Number(currentMargin) < 0
      : false;

  return (
    <section className={styles.preview} aria-labelledby="product-preview-title">
      <div className={styles.previewHeader}>
        <h3 id="product-preview-title" className={styles.previewTitle}>
          Vista previa financiera
        </h3>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={!suggestedPrice}
          onClick={() => {
            if (suggestedPrice) {
              onUseSuggestedPrice(suggestedPrice);
            }
          }}
        >
          Utilizar precio sugerido
        </Button>
      </div>
      <dl className={styles.previewGrid}>
        <div>
          <dt>Ganancia bruta</dt>
          <dd>{formatMoney(metrics?.profit ?? null)}</dd>
        </div>
        <div>
          <dt>Margen actual</dt>
          <dd className={negativeMargin ? styles.negative : undefined}>
            {formatPercent(currentMargin)}
          </dd>
        </div>
        <div>
          <dt>Margen deseado</dt>
          <dd>
            {targetMargin.trim().length === 0
              ? "Indefinido"
              : formatPercent(
                  Number.isFinite(Number(targetMargin)) ? targetMargin : null,
                )}
          </dd>
        </div>
        <div>
          <dt>Precio sugerido</dt>
          <dd>{formatMoney(suggestedPrice)}</dd>
        </div>
        <div>
          <dt>Markup</dt>
          <dd>
            {metrics?.markup == null
              ? "Indefinido"
              : formatPercent(metrics.markup)}
          </dd>
        </div>
        <div>
          <dt>Diferencia vs. sugerido</dt>
          <dd>{formatMoney(metrics?.price_difference ?? null)}</dd>
        </div>
      </dl>
      {negativeMargin ? (
        <p className={styles.previewNote} role="status">
          El margen actual es negativo: el precio de venta no cubre el costo.
        </p>
      ) : null}
      {!metrics ? (
        <p className={styles.previewNote}>
          Completá costo, precio de venta y margen deseado con valores válidos
          para calcular los indicadores.
        </p>
      ) : null}
    </section>
  );
}
