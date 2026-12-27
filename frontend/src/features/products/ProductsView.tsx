import { useMemo, useState } from "react";
import { Package, SearchX } from "lucide-react";
import type { CreateProduct, ProductSortBy, UpdateProduct } from "@marginok/shared";
import type { CatalogState } from "../catalog/useCatalog";
import {
  Button,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  PageHeader,
  Pagination,
  Skeleton,
} from "../../components/ui";
import { CatalogMemoryError } from "../catalog/catalog-memory";
import { useToast } from "../notifications/toast-context";
import { PendingActionModal } from "./PendingActionModal";
import { ProductFormModal } from "./ProductFormModal";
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
  onCreate: (input: CreateProduct) => Promise<Product>;
  onUpdate: (uuid: string, input: UpdateProduct) => Promise<Product>;
  onDelete: (uuid: string) => Promise<void>;
}

function mutationErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof CatalogMemoryError || error instanceof Error) {
    return error.message;
  }

  return fallback;
}

export function ProductsView({
  catalog,
  onRetry,
  onCreate,
  onUpdate,
  onDelete,
}: ProductsViewProps) {
  const { notify } = useToast();
  const [query, setQuery] = useState<ProductQuery>(DEFAULT_PRODUCT_QUERY);
  const [createOpen, setCreateOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [deletingProduct, setDeletingProduct] = useState<Product | null>(null);
  const [simulateOpen, setSimulateOpen] = useState(false);
  const [simulateProductName, setSimulateProductName] = useState<string>();
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);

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
    if (action === "edit") {
      setEditingProduct(product);
      return;
    }

    if (action === "delete") {
      setDeletingProduct(product);
      return;
    }

    setSimulateProductName(product.name);
    setSimulateOpen(true);
  };

  const handleCreate = async (input: CreateProduct) => {
    if (submitting) {
      return;
    }

    setSubmitting(true);

    try {
      await onCreate(input);
      setCreateOpen(false);
      notify("success", "Producto creado correctamente.");
    } catch (error) {
      notify(
        "error",
        `Error al crear un producto. ${mutationErrorMessage(error, "No se pudo crear el producto.")}`,
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdate = async (input: UpdateProduct) => {
    if (!editingProduct || submitting) {
      return;
    }

    setSubmitting(true);

    try {
      await onUpdate(editingProduct.uuid, input);
      setEditingProduct(null);
      notify("success", "Producto actualizado correctamente.");
    } catch (error) {
      notify(
        "error",
        `Error al actualizar un producto. ${mutationErrorMessage(error, "No se pudo actualizar el producto.")}`,
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingProduct || deleting) {
      return;
    }

    setDeleting(true);

    try {
      await onDelete(deletingProduct.uuid);
      setDeletingProduct(null);
      notify("success", "Producto eliminado correctamente.");
    } catch (error) {
      notify(
        "error",
        `Error al eliminar un producto. ${mutationErrorMessage(error, "No se pudo eliminar el producto.")}`,
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className={styles.page}>
      <PageHeader
        title="Productos"
        description="Administrá costos, precios de venta y márgenes de ganancia."
        actions={
          <Button onClick={() => setCreateOpen(true)}>Nuevo producto</Button>
        }
      />

      <p className={styles.sessionNote}>
        Los cambios de esta pantalla se conservan solo durante esta sesión y
        todavía no se envían al servidor.
      </p>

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

      {catalog.status === "success" ? (
        <>
          <ProductFormModal
            mode="create"
            open={createOpen}
            categories={catalog.categories}
            submitting={submitting}
            onClose={() => setCreateOpen(false)}
            onCreate={handleCreate}
            onUpdate={async () => undefined}
          />
          <ProductFormModal
            mode="edit"
            open={editingProduct !== null}
            categories={catalog.categories}
            product={editingProduct ?? undefined}
            submitting={submitting}
            onClose={() => setEditingProduct(null)}
            onCreate={async () => undefined}
            onUpdate={handleUpdate}
          />
        </>
      ) : null}

      <ConfirmDialog
        open={deletingProduct !== null}
        title="Eliminar producto"
        description={
          deletingProduct
            ? `Se eliminará ${deletingProduct.name}. Esta acción no se puede deshacer.`
            : "Esta acción no se puede deshacer."
        }
        confirmLabel="Eliminar producto"
        loading={deleting}
        onCancel={() => {
          if (!deleting) {
            setDeletingProduct(null);
          }
        }}
        onConfirm={() => {
          void handleDelete();
        }}
      />

      <PendingActionModal
        action={simulateOpen ? "simulate" : null}
        productName={simulateProductName}
        onClose={() => {
          setSimulateOpen(false);
          setSimulateProductName(undefined);
        }}
      />
    </div>
  );
}
