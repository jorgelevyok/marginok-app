import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "./Button";
import { Select } from "./Select";
import styles from "./Pagination.module.css";
import type { PaginationMeta } from "../../api/contracts";

interface PaginationProps {
  meta: PaginationMeta;
  onPageChange: (page: number) => void;
  onLimitChange: (limit: number) => void;
  pageSizeOptions?: readonly number[];
}

function getPageItems(page: number, totalPages: number): Array<number | "ellipsis"> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const items: Array<number | "ellipsis"> = [1];
  const start = Math.max(2, page - 1);
  const end = Math.min(totalPages - 1, page + 1);

  if (start > 2) {
    items.push("ellipsis");
  }

  for (let current = start; current <= end; current += 1) {
    items.push(current);
  }

  if (end < totalPages - 1) {
    items.push("ellipsis");
  }

  items.push(totalPages);
  return items;
}

export function Pagination({
  meta,
  onPageChange,
  onLimitChange,
  pageSizeOptions = [10, 20, 50],
}: PaginationProps) {
  const { page, limit, total, totalPages } = meta;
  const from = total === 0 ? 0 : (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);
  const pageItems = getPageItems(page, Math.max(totalPages, 1));

  return (
    <nav className={styles.pagination} aria-label="Paginación de productos">
      <p className={styles.summary}>
        {total === 0
          ? "0 resultados"
          : `Mostrando ${from}–${to} de ${total} resultados`}
      </p>

      <div className={styles.controls}>
        <Select
          label="Por página"
          value={String(limit)}
          options={pageSizeOptions.map((option) => ({
            value: String(option),
            label: String(option),
          }))}
          onChange={(event) => onLimitChange(Number(event.target.value))}
        />

        <div className={styles.pages}>
          <Button
            variant="secondary"
            size="sm"
            className={styles.navButton}
            onClick={() => onPageChange(page - 1)}
            disabled={page <= 1 || totalPages === 0}
            aria-label="Página anterior"
          >
            <ChevronLeft size={16} strokeWidth={1.75} aria-hidden="true" />
            Anterior
          </Button>

          {pageItems.map((item, index) =>
            item === "ellipsis" ? (
              <span key={`ellipsis-${index}`} className={styles.ellipsis}>
                …
              </span>
            ) : (
              <Button
                key={item}
                variant={item === page ? "primary" : "secondary"}
                size="sm"
                className={styles.pageButton}
                onClick={() => onPageChange(item)}
                aria-current={item === page ? "page" : undefined}
                aria-label={`Página ${item}`}
                disabled={totalPages === 0}
              >
                {item}
              </Button>
            ),
          )}

          <Button
            variant="secondary"
            size="sm"
            className={styles.navButton}
            onClick={() => onPageChange(page + 1)}
            disabled={totalPages === 0 || page >= totalPages}
            aria-label="Página siguiente"
          >
            Siguiente
            <ChevronRight size={16} strokeWidth={1.75} aria-hidden="true" />
          </Button>
        </div>
      </div>
    </nav>
  );
}
