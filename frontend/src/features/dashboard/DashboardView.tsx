import { Link } from "react-router-dom";
import { LayoutDashboard } from "lucide-react";
import type { CatalogState } from "../catalog/useCatalog";
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  PageHeader,
  Skeleton,
} from "../../components/ui";
import { formatMoney, formatPercent } from "../../lib/format";
import { MARGIN_STATUS_LABELS } from "../../lib/margin-status";
import { MarginBadge } from "../products/MarginBadge";
import { getProductMarginStatus } from "../../lib/margin-status";
import {
  buildCategoryMargins,
  buildDashboardMetrics,
  buildMarginDistribution,
  getReviewProducts,
} from "./dashboard-metrics";
import styles from "./DashboardView.module.css";

interface DashboardViewProps {
  catalog: CatalogState;
  onRetry: () => void;
}

export function DashboardView({ catalog, onRetry }: DashboardViewProps) {
  if (catalog.status === "loading") {
    return (
      <div className={styles.page}>
        <PageHeader
          title="Resumen"
          description="Vista general de productos, márgenes y precios del comercio."
        />
        <div className={styles.metrics} aria-busy="true">
          <Skeleton height="88px" />
          <Skeleton height="88px" />
          <Skeleton height="88px" />
          <Skeleton height="88px" />
        </div>
      </div>
    );
  }

  if (catalog.status === "error") {
    return (
      <div className={styles.page}>
        <PageHeader
          title="Resumen"
          description="Vista general de productos, márgenes y precios del comercio."
        />
        <ErrorState
          title="No se pudo cargar el resumen"
          description={catalog.message}
          action={<Button onClick={onRetry}>Reintentar</Button>}
        />
      </div>
    );
  }

  const metrics = buildDashboardMetrics(catalog.products);
  const distribution = buildMarginDistribution(catalog.products);
  const categoryMargins = buildCategoryMargins(catalog.products);
  const reviewProducts = getReviewProducts(catalog.products);
  const maxCategoryMargin = Math.max(
    ...categoryMargins.map((item) => Number(item.averageMargin ?? 0)),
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

      {catalog.products.length === 0 ? (
        <EmptyState
          icon={LayoutDashboard}
          title="Todavía no hay productos para resumir"
          description="Cuando existan productos, vas a ver acá los indicadores del comercio."
        />
      ) : (
        <>
          <section className={styles.metrics} aria-label="Indicadores principales">
            <article className={styles.metric}>
              <h2>Total de productos</h2>
              <p>{metrics.totalProducts}</p>
            </article>
            <article className={styles.metric}>
              <h2>Margen promedio</h2>
              <p>{formatPercent(metrics.averageMargin)}</p>
            </article>
            <article className={styles.metric}>
              <h2>Por debajo del margen deseado</h2>
              <p>{metrics.belowTargetCount}</p>
            </article>
            <article className={styles.metric}>
              <h2>Ganancia bruta promedio por producto</h2>
              <p>{formatMoney(metrics.averageProfit)}</p>
            </article>
          </section>

          <div className={styles.grid}>
            <Card title="Cumplimiento del margen deseado">
              <ul className={styles.bars}>
                {distribution.map((item) => (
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
                            metrics.totalProducts === 0
                              ? 0
                              : (item.count / metrics.totalProducts) * 100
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
                {categoryMargins.map((item) => (
                  <li key={item.uuid}>
                    <div className={styles.barLabel}>
                      <span>{item.name}</span>
                      <span>{formatPercent(item.averageMargin)}</span>
                    </div>
                    <div className={styles.track} aria-hidden="true">
                      <span
                        className={styles.fill}
                        style={{
                          width: `${
                            item.averageMargin === null
                              ? 0
                              : (Number(item.averageMargin) / maxCategoryMargin) *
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
            {reviewProducts.length === 0 ? (
              <p className={styles.note}>
                Todos los productos con margen definido cumplen el objetivo.
              </p>
            ) : (
              <ul className={styles.reviewList}>
                {reviewProducts.map((product) => (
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
        </>
      )}
    </div>
  );
}
