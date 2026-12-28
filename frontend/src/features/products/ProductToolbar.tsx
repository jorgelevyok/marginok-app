import type { ProductSortBy, ProductSortOrder } from "@marginok/shared";
import type { Category } from "../../api/contracts";
import { BusyIndicator, Button, Input, Select } from "../../components/ui";
import type { MarginStatusFilter } from "../../lib/margin-status";
import type { ProductQuery } from "./query-products";
import styles from "./ProductToolbar.module.css";

interface ProductToolbarProps {
  query: ProductQuery;
  categories: readonly Category[];
  resultCount: number;
  onQueryChange: (patch: Partial<ProductQuery>) => void;
  onSearchChange: (search: string) => void;
  onClear: () => void;
  busy?: boolean;
  busyLabel?: string;
}

const SORT_OPTIONS: Array<{ value: ProductSortBy; label: string }> = [
  { value: "name", label: "Nombre" },
  { value: "sku", label: "SKU" },
  { value: "cost", label: "Costo" },
  { value: "sale_price", label: "Precio de venta" },
  { value: "target_margin", label: "Margen deseado" },
  { value: "created_at", label: "Fecha de alta" },
];

const ORDER_OPTIONS: Array<{ value: ProductSortOrder; label: string }> = [
  { value: "asc", label: "Ascendente" },
  { value: "desc", label: "Descendente" },
];

const MARGIN_OPTIONS: Array<{ value: MarginStatusFilter; label: string }> = [
  { value: "all", label: "Todos los estados" },
  { value: "meets", label: "Cumple el objetivo" },
  { value: "below", label: "Por debajo del objetivo" },
  { value: "negative", label: "Margen negativo" },
  { value: "undefined", label: "Margen indefinido" },
];

export function ProductToolbar({
  query,
  categories,
  resultCount,
  onQueryChange,
  onSearchChange,
  onClear,
  busy = false,
  busyLabel = "Actualizando productos...",
}: ProductToolbarProps) {
  const hasFilters =
    query.search.length > 0 ||
    query.categoryUuid.length > 0 ||
    query.marginStatus !== "all" ||
    query.sortBy !== "name" ||
    query.sortOrder !== "asc";

  return (
    <div className={styles.toolbar}>
      <div className={styles.filters}>
        <Input
          label="Buscar"
          type="search"
          placeholder="Nombre o SKU"
          value={query.search}
          onChange={(event) => onSearchChange(event.target.value)}
        />
        <Select
          label="Categoría"
          value={query.categoryUuid}
          options={[
            { value: "", label: "Todas las categorías" },
            ...categories.map((category) => ({
              value: category.uuid,
              label: category.name,
            })),
          ]}
          onChange={(event) =>
            onQueryChange({ categoryUuid: event.target.value, page: 1 })
          }
        />
        <Select
          label="Estado del margen"
          value={query.marginStatus}
          options={MARGIN_OPTIONS}
          onChange={(event) =>
            onQueryChange({
              marginStatus: event.target.value as MarginStatusFilter,
              page: 1,
            })
          }
        />
        <Select
          label="Ordenar por"
          value={query.sortBy}
          options={SORT_OPTIONS}
          onChange={(event) =>
            onQueryChange({
              sortBy: event.target.value as ProductSortBy,
              page: 1,
            })
          }
        />
        <Select
          label="Orden"
          value={query.sortOrder}
          options={ORDER_OPTIONS}
          onChange={(event) =>
            onQueryChange({
              sortOrder: event.target.value as ProductSortOrder,
              page: 1,
            })
          }
        />
      </div>

      <div className={styles.meta}>
        <div className={styles.metaStart}>
          <p className={styles.count} aria-live="polite" aria-atomic="true">
            {resultCount === 1 ? "1 producto" : `${resultCount} productos`}
          </p>
          {busy ? <BusyIndicator label={busyLabel} /> : null}
        </div>
        <Button variant="secondary" onClick={onClear} disabled={!hasFilters}>
          Limpiar filtros
        </Button>
      </div>
    </div>
  );
}
