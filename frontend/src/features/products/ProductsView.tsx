import { useMemo, useState } from "react";
import { Package, SearchX } from "lucide-react";
import type { ProductSortBy } from "@marginok/shared";
import type { CatalogState } from "../catalog/useCatalog";
import {
  Button,
  EmptyState,
  ErrorState,
  PageHeader,
  Pagination,
  Skeleton,
} from "../../components/ui";
import { PendingActionModal, type PendingProductAction } from "./PendingActionModal";
import { ProductTable, type ProductAction } from "./ProductTable";
import { ProductToolbar } from "./ProductToolbar";
import {
  DEFAULT_PRODUCT_QUERY,
  queryProducts,
  type ProductQuery,
} from "./query-products";
import styles from "./ProductsView.module.css";
import type { Product } from "../../api/contracts";

interface ProductsViewProps {
  catalog: CatalogState;
  onRetry: () => void;
}

export function ProductsView({ catalog, onRetry }: ProductsViewProps) {
  const [query, setQuery] = useState<ProductQuery>(DEFAULT_PRODUCT_QUERY);
  const [pendingAction, setPendingAction] = useState<PendingProductAction | null>(
    null,
  );
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const result = useMemo(() => {
    if (catalog.status !== "success") {
      return null;
    }

    return queryProducts(catalog.products, query);
  }, [catalog, query]);

  const updateQuery = (patch: Partial<ProductQuery>) => {
    setQuery((current) => ({ ...current, ...patch }));
  };

  const handleSort = (sortBy: ProductSortBy) => {
    setQuery((current) => ({
      ...current,
      sortBy,
      sortOrder:
        current.sortBy === sortBy && current.sortOrder === "asc" ? "desc" : "asc",
      page: 1,
    }));
  };

  const openAction = (action: ProductAction, product: Product) => {
    setSelectedProduct(product);
    setPendingAction(action);
  };

  return (
    <div className={styles.page}>
      <PageHeader
        title="Productos"
        description="Administrá costos, precios de venta y márgenes de ganancia."
        actions={
          <Button onClick={() => setPendingAction("create")}>Nuevo producto</Button>
        }
      />

      {catalog.status === "loading" ? (
        <div className={styles.skeleton} aria-busy="true" aria-live="polite">
          <Skeleton height="36px" />
          <Skeleton height="280px" />
        </div>
      ) : null}

      {catalog.status === "error" ? (
        <ErrorState
          title="No se pudieron cargar los productos"
          description={catalog.message}
          action={<Button onClick={onRetry}>Reintentar</Button>}
        />
      ) : null}

      {catalog.status === "success" && result ? (
        <>
          <ProductToolbar
            query={query}
            categories={catalog.categories}
            resultCount={result.meta.total}
            onQueryChange={updateQuery}
            onClear={() => setQuery(DEFAULT_PRODUCT_QUERY)}
          />

          {catalog.products.length === 0 ? (
            <EmptyState
              icon={Package}
              title="Todavía no hay productos"
              description="Cuando existan productos, van a aparecer en esta tabla."
            />
          ) : null}

          {catalog.products.length > 0 && result.meta.total === 0 ? (
            <EmptyState
              icon={SearchX}
              title="No hay resultados para esa búsqueda"
              description="Probá con otro nombre, SKU o filtro."
              action={
                <Button variant="secondary" onClick={() => setQuery(DEFAULT_PRODUCT_QUERY)}>
                  Limpiar filtros
                </Button>
              }
            />
          ) : null}

          {result.data.length > 0 ? (
            <>
              <ProductTable
                products={result.data}
                sortBy={query.sortBy}
                sortOrder={query.sortOrder}
                onSort={handleSort}
                onAction={openAction}
              />
              <Pagination
                meta={result.meta}
                onPageChange={(page) => updateQuery({ page })}
                onLimitChange={(limit) => updateQuery({ limit, page: 1 })}
              />
            </>
          ) : null}
        </>
      ) : null}

      <PendingActionModal
        action={pendingAction}
        productName={selectedProduct?.name}
        onClose={() => {
          setPendingAction(null);
          setSelectedProduct(null);
        }}
      />
    </div>
  );
}
