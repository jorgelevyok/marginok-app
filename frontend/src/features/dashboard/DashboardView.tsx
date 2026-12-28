import { Link } from "react-router-dom";
import { LayoutDashboard } from "lucide-react";
import {
  BusyIndicator,
  Button,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  Skeleton,
} from "../../components/ui";
import { getErrorMessage, isAbortError } from "../../api/http-error";
import { formatMoney, formatPercent } from "../../lib/format";
import { MARGIN_STATUS_LABELS } from "../../lib/margin-status";
import { MarginBadge } from "../products/MarginBadge";
import { getProductMarginStatus } from "../../lib/margin-status";
import type { MarginStatus } from "../../lib/margin-status";
import { useDashboardQuery } from "./use-dashboard";
import styles from "./DashboardView.module.css";

const DISTRIBUTION_FILL: Record<MarginStatus, string> = {
  meets: styles.fillMeets,
  below: styles.fillBelow,
  negative: styles.fillNegative,
  undefined: styles.fillUndefined,
};

function categoryBarWidth(margin: string | null): number {
  if (margin === null) {
    return 0;
  }

  const value = Number(margin);
  if (!Number.isFinite(value)) {
    return 0;
  }

  return Math.min(100, Math.abs(value));
}

export function DashboardView() {
  const dashboardQuery = useDashboardQuery();

  if (
    dashboardQuery.isPending ||
    (dashboardQuery.isError && isAbortError(dashboardQuery.error))
  ) {
    return (
      <div className={styles.page}>
        <PageHeader
          title="Resumen"
          description="Vista general de productos, márgenes y precios del comercio."
        />
        <LoadingState label="Cargando resumen">
          <div className={styles.metrics}>
            <Skeleton height="112px" />
            <Skeleton height="112px" />
            <Skeleton height="112px" />
            <Skeleton height="112px" />
          </div>
        </LoadingState>
      </div>
    );
  }

  if (dashboardQuery.isError || !dashboardQuery.data) {
    return (
      <div className={styles.page}>
        <PageHeader
          title="Resumen"
          description="Vista general de productos, márgenes y precios del comercio."
        />
        <ErrorState
          title="No se pudo cargar el resumen"
          description={getErrorMessage(
            dashboardQuery.error,
            "No se pudo cargar el resumen.",
          )}
          action={
            <Button
              onClick={() => {
                void dashboardQuery.refetch();
              }}
            >
              Reintentar
            </Button>
          }
        />
      </div>
    );
  }

  const summary = dashboardQuery.data;

  return (
    <div className={styles.page}>
      <PageHeader
        title="Resumen"
        description="Vista general de productos, márgenes y precios del comercio."
        actions={
          <Link to="/products" className={styles.productsLink}>
            Ir a productos
          </Link>
        }
      />

      <p className={styles.note}>
        Los importes corresponden a valores unitarios de cada producto. No
        representan ventas ni la ganancia real del comercio.
      </p>

      {dashboardQuery.isFetching ? (
        <BusyIndicator label="Actualizando indicadores..." />
      ) : null}

      {summary.total_products === 0 ? (
        <EmptyState
          icon={LayoutDashboard}
          title="Todavía no hay productos para resumir"
          description="El comercio todavía no tiene productos. Los indicadores van a aparecer cuando exista información suficiente."
          action={
            <Link to="/products" className={styles.productsLink}>
              Ir a productos
            </Link>
          }
        />
      ) : (
        <div
          className={styles.stack}
          aria-busy={dashboardQuery.isFetching || undefined}
        >
          <section className={styles.metrics} aria-label="Indicadores principales">
            <article className={styles.metric}>
              <h2>Total de productos</h2>
              <p>{summary.total_products}</p>
            </article>
            <article className={styles.metric}>
              <h2>Margen promedio</h2>
              <p>{formatPercent(summary.average_margin)}</p>
            </article>
            <article className={styles.metric}>
              <h2>Por debajo del margen deseado</h2>
              <p>{summary.below_target_count}</p>
            </article>
            <article className={styles.metric}>
              <h2>Ganancia bruta promedio por producto</h2>
              <p>{formatMoney(summary.average_profit)}</p>
            </article>
          </section>

          <div className={styles.grid}>
            <Card title="Cumplimiento del margen deseado">
              <ul className={styles.bars}>
                {summary.distribution.map((item) => (
                  <li key={item.status}>
                    <div className={styles.barLabel}>
                      <MarginBadge status={item.status} />
                      <span className={styles.barValue}>{item.count}</span>
                    </div>
                    <div className={styles.track} aria-hidden="true">
                      <span
                        className={DISTRIBUTION_FILL[item.status]}
                        style={{
                          width: `${
                            summary.total_products === 0
                              ? 0
                              : (item.count / summary.total_products) * 100
                          }%`,
                        }}
                      />
                    </div>
                    <span className="visually-hidden">
                      {MARGIN_STATUS_LABELS[item.status]}: {item.count} productos
                    </span>
                  </li>
                ))}
              </ul>
            </Card>

            <Card title="Margen promedio por categoría">
              <p className={styles.scaleNote}>Escala porcentual de 0% a 100%.</p>
              <ul className={styles.bars}>
                {summary.categories.map((item) => {
                  const marginValue =
                    item.average_margin === null
                      ? null
                      : Number(item.average_margin);
                  const negative =
                    marginValue !== null &&
                    Number.isFinite(marginValue) &&
                    marginValue < 0;

                  return (
                    <li key={item.uuid}>
                      <div className={styles.barLabel}>
                        <span>{item.name}</span>
                        <span className={styles.barValue}>
                          {formatPercent(item.average_margin)}
                        </span>
                      </div>
                      <div className={styles.track} aria-hidden="true">
                        <span
                          className={negative ? styles.fillNegative : styles.fill}
                          style={{
                            width: `${categoryBarWidth(item.average_margin)}%`,
                          }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            </Card>
          </div>

          <Card title="Productos que requieren revisión">
            {summary.review_products.length === 0 ? (
              <p className={styles.note}>
                Todos los productos con margen definido cumplen el objetivo.
              </p>
            ) : (
              <>
                <div className={styles.reviewHeader} aria-hidden="true">
                  <span>Producto</span>
                  <span>SKU</span>
                  <span>Margen actual</span>
                  <span>Estado del margen</span>
                </div>
                <ul className={styles.reviewList}>
                  {summary.review_products.map((product) => (
                    <li key={product.uuid} className={styles.reviewRow}>
                      <strong className={styles.reviewName}>{product.name}</strong>
                      <span className={styles.reviewSku}>{product.sku}</span>
                      <span className={styles.reviewMargin}>
                        {formatPercent(product.current_margin)}
                      </span>
                      <span className={styles.reviewStatus}>
                        <MarginBadge status={getProductMarginStatus(product)} />
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
