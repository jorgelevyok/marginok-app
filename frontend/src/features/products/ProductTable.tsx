import type { ProductSortBy, ProductSortOrder } from "@marginok/shared";
import { Calculator, Pencil, Trash2 } from "lucide-react";
import type { Product } from "../../api/contracts";
import { IconButton, Tooltip } from "../../components/ui";
import { formatMoney, formatPercent } from "../../lib/format";
import { getProductMarginStatus } from "../../lib/margin-status";
import { MarginBadge } from "./MarginBadge";
import { ProductUpdateStatus } from "./ProductUpdateStatus";
import { isProductUpdatePending } from "./product-update-lock";
import styles from "./ProductTable.module.css";

export type ProductAction = "edit" | "delete" | "simulate";

interface ProductTableProps {
  products: readonly Product[];
  sortBy: ProductSortBy;
  sortOrder: ProductSortOrder;
  onSort: (sortBy: ProductSortBy) => void;
  onAction: (action: ProductAction, product: Product) => void;
}

const SORTABLE_COLUMNS: Array<{
  key: ProductSortBy | null;
  label: string;
  numeric?: boolean;
}> = [
  { key: "name", label: "Producto" },
  { key: "sku", label: "SKU" },
  { key: null, label: "Categoría" },
  { key: "cost", label: "Costo", numeric: true },
  { key: "sale_price", label: "Precio de venta", numeric: true },
  { key: null, label: "Ganancia bruta", numeric: true },
  { key: null, label: "Margen actual", numeric: true },
  { key: "target_margin", label: "Margen deseado", numeric: true },
  { key: null, label: "Precio sugerido", numeric: true },
  { key: null, label: "Estado del margen" },
  { key: null, label: "Acciones" },
];

function ariaSort(
  column: ProductSortBy | null,
  sortBy: ProductSortBy,
  sortOrder: ProductSortOrder,
): "ascending" | "descending" | "none" | undefined {
  if (column === null) {
    return undefined;
  }

  if (column !== sortBy) {
    return "none";
  }

  return sortOrder === "asc" ? "ascending" : "descending";
}

export function ProductTable({
  products,
  sortBy,
  sortOrder,
  onSort,
  onAction,
}: ProductTableProps) {
  return (
    <div
      className={styles.scroller}
      tabIndex={0}
      role="region"
      aria-label="Tabla de productos, desplazamiento horizontal"
    >
      <table className={styles.table}>
        <caption className="visually-hidden">Listado de productos</caption>
        <thead>
          <tr>
            {SORTABLE_COLUMNS.map((column) => (
              <th
                key={column.label}
                scope="col"
                aria-sort={ariaSort(column.key, sortBy, sortOrder)}
                className={
                  column.label === "Acciones"
                    ? styles.actionsHead
                    : column.numeric
                      ? styles.numeric
                      : undefined
                }
              >
                {column.key ? (
                  <button
                    type="button"
                    className={styles.sortButton}
                    onClick={() => onSort(column.key as ProductSortBy)}
                    aria-label={`Ordenar por ${column.label}`}
                  >
                    {column.label}
                    {column.key === sortBy ? (
                      <span className={styles.sortIcon} aria-hidden="true">
                        {sortOrder === "asc" ? "↑" : "↓"}
                      </span>
                    ) : null}
                  </button>
                ) : (
                  column.label
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {products.map((product) => {
            const pending = isProductUpdatePending(product.uuid);

            return (
            <tr key={product.uuid} aria-busy={pending || undefined}>
              <th scope="row" className={styles.productName}>
                {product.name}
                <ProductUpdateStatus uuid={product.uuid} />
              </th>
              <td>{product.sku}</td>
              <td>{product.category.name}</td>
              <td className={styles.numeric}>{formatMoney(product.cost)}</td>
              <td className={styles.numeric}>{formatMoney(product.sale_price)}</td>
              <td className={styles.numeric}>{formatMoney(product.profit)}</td>
              <td className={styles.numeric}>
                {formatPercent(product.current_margin)}
              </td>
              <td className={styles.numeric}>
                {formatPercent(product.target_margin)}
              </td>
              <td className={styles.numeric}>
                {formatMoney(product.suggested_price)}
              </td>
              <td>
                <MarginBadge status={getProductMarginStatus(product)} />
              </td>
              <td className={styles.actionsCell}>
                <div className={styles.actions}>
                  <Tooltip content="Editar producto" placement="bottom">
                    <IconButton
                      label={`Editar ${product.name}`}
                      icon={Pencil}
                      disabled={pending}
                      onClick={() => onAction("edit", product)}
                    />
                  </Tooltip>
                  <Tooltip content="Simular aumento de costo" placement="bottom">
                    <IconButton
                      label={`Simular aumento de ${product.name}`}
                      icon={Calculator}
                      onClick={() => onAction("simulate", product)}
                    />
                  </Tooltip>
                  <Tooltip content="Eliminar producto" placement="bottom">
                    <IconButton
                      label={`Eliminar ${product.name}`}
                      icon={Trash2}
                      onClick={() => onAction("delete", product)}
                    />
                  </Tooltip>
                </div>
              </td>
            </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
