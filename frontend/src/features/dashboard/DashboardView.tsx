import { Link } from "react-router-dom";
import { LayoutDashboard } from "lucide-react";
import {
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
import { useDashboardQuery } from "./use-dashboard";
import styles from "./DashboardView.module.css";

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
            <Skeleton height="88px" />
            <Skeleton height="88px" />
            <Skeleton height="88px" />
            <Skeleton height="88px" />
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
  const maxCategoryMargin = Math.max(
    ...summary.categories.map((item) => Number(item.average_margin ?? 0)),
    1,
  );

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
        <p className={styles.note}>Actualizando indicadores...</p>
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
        <div aria-busy={dashboardQuery.isFetching || undefined}>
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
                      <span>{item.count}</span>
                    </div>
                    <div className={styles.track} aria-hidden="true">
                      <span
                        className={styles.fill}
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
              <ul className={styles.bars}>
                {summary.categories.map((item) => (
                  <li key={item.uuid}>
                    <div className={styles.barLabel}>
                      <span>{item.name}</span>
                      <span>{formatPercent(item.average_margin)}</span>
                    </div>
                    <div className={styles.track} aria-hidden="true">
                      <span
                        className={styles.fill}
                        style={{
                          width: `${
                            item.average_margin === null
                              ? 0
                              : (Number(item.average_margin) / maxCategoryMargin) *
                                100
                          }%`,
                        }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          </div>

          <Card title="Productos que requieren revisión">
            {summary.review_products.length === 0 ? (
              <p className={styles.note}>
                Todos los productos con margen definido cumplen el objetivo.
              </p>
            ) : (
              <ul className={styles.reviewList}>
                {summary.review_products.map((product) => (
                  <li key={product.uuid}>
                    <div>
                      <strong>{product.name}</strong>
                      <p>
                        {product.sku} · {formatPercent(product.current_margin)}
                      </p>
                    </div>
                    <MarginBadge status={getProductMarginStatus(product)} />
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
