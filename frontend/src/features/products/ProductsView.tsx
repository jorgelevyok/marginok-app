import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Package, SearchX } from "lucide-react";
import type { CreateProduct, ProductSortBy, UpdateProduct } from "@marginok/shared";
import {
  Button,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  PageHeader,
  Pagination,
  Skeleton,
} from "../../components/ui";
import { getErrorMessage } from "../../api/http-error";
import { useCategoriesQuery } from "../categories/use-categories";
import { useToast } from "../notifications/toast-context";
import { ProductFormModal } from "./ProductFormModal";
import { ProductTable, type ProductAction } from "./ProductTable";
import { ProductToolbar } from "./ProductToolbar";
import {
  DEFAULT_PRODUCT_QUERY,
  toProductListQuery,
  type ProductQuery,
} from "./query-products";
import {
  useCreateProduct,
  useDeleteProduct,
  useProductQuery,
  useProductsQuery,
  useUpdateProduct,
} from "./use-products";
import styles from "./ProductsView.module.css";
import type { Product } from "../../api/contracts";

function hasActiveFilters(query: ProductQuery): boolean {
  return (
    query.search.trim().length > 0 ||
    query.categoryUuid.length > 0 ||
    query.marginStatus !== "all"
  );
}

export function ProductsView() {
  const { notify } = useToast();
  const navigate = useNavigate();
  const [query, setQuery] = useState<ProductQuery>(DEFAULT_PRODUCT_QUERY);
  const [createOpen, setCreateOpen] = useState(false);
  const [editingUuid, setEditingUuid] = useState<string | null>(null);
  const [deletingProduct, setDeletingProduct] = useState<Product | null>(null);
  const [createError, setCreateError] = useState<string | null>(null);
  const [editError, setEditError] = useState<string | null>(null);

  const listQuery = useMemo(() => toProductListQuery(query), [query]);
  const productsQuery = useProductsQuery(listQuery);
  const categoriesQuery = useCategoriesQuery();
  const editingQuery = useProductQuery(editingUuid ?? undefined);
  const createMutation = useCreateProduct();
  const updateMutation = useUpdateProduct();
  const deleteMutation = useDeleteProduct();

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
      setEditError(null);
      setEditingUuid(product.uuid);
      return;
    }

    if (action === "delete") {
      setDeletingProduct(product);
      return;
    }

    navigate("/simulator", { state: { productUuid: product.uuid } });
  };

  const handleCreate = async (input: CreateProduct) => {
    if (createMutation.isPending) {
      return;
    }

    setCreateError(null);

    try {
      await createMutation.mutateAsync(input);
      setCreateOpen(false);
      notify("success", "Producto creado correctamente.");
    } catch (error) {
      const message = getErrorMessage(error, "No se pudo crear el producto.");
      setCreateError(message);
      notify("error", `Error al crear un producto. ${message}`);
    }
  };

  const handleUpdate = async (input: UpdateProduct) => {
    if (!editingUuid || updateMutation.isPending) {
      return;
    }

    setEditError(null);

    try {
      await updateMutation.mutateAsync({ uuid: editingUuid, input });
      setEditingUuid(null);
      notify("success", "Producto actualizado correctamente.");
    } catch (error) {
      const message = getErrorMessage(
        error,
        "No se pudo actualizar el producto.",
      );
      setEditError(message);
      notify("error", `Error al actualizar un producto. ${message}`);
    }
  };

  const handleDelete = async () => {
    if (!deletingProduct || deleteMutation.isPending) {
      return;
    }

    try {
      await deleteMutation.mutateAsync(deletingProduct.uuid);
      setDeletingProduct(null);
      notify("success", "Producto eliminado correctamente.");
    } catch (error) {
      notify(
        "error",
        `Error al eliminar un producto. ${getErrorMessage(error, "No se pudo eliminar el producto.")}`,
      );
    }
  };

  const retry = () => {
    void productsQuery.refetch();
    void categoriesQuery.refetch();
  };

  const isInitialLoading =
    (productsQuery.isPending && !productsQuery.data) ||
    (categoriesQuery.isPending && !categoriesQuery.data);
  const loadError = productsQuery.error ?? categoriesQuery.error;
  const result = productsQuery.data;
  const categories = categoriesQuery.data ?? [];
  const catalogIsEmpty =
    result !== undefined &&
    result.meta.total === 0 &&
    !hasActiveFilters(query);
  const searchHasNoResults =
    result !== undefined &&
    result.meta.total === 0 &&
    hasActiveFilters(query);

  return (
    <div className={styles.page}>
      <PageHeader
        title="Productos"
        description="Administrá costos, precios de venta y márgenes de ganancia."
        actions={
          <Button onClick={() => setCreateOpen(true)}>Nuevo producto</Button>
        }
      />

      {isInitialLoading ? (
        <div className={styles.skeleton} aria-busy="true" aria-live="polite">
          <Skeleton height="36px" />
          <Skeleton height="280px" />
        </div>
      ) : null}

      {loadError && !result ? (
        <ErrorState
          title="No se pudieron cargar los productos"
          description={getErrorMessage(
            loadError,
            "No se pudieron cargar los productos.",
          )}
          action={<Button onClick={retry}>Reintentar</Button>}
        />
      ) : null}

      {result && categoriesQuery.data ? (
        <>
          {productsQuery.isFetching ? (
            <p className={styles.sessionNote} aria-live="polite">
              Actualizando productos...
            </p>
          ) : null}

          <ProductToolbar
            query={query}
            categories={categories}
            resultCount={result.meta.total}
            onQueryChange={updateQuery}
            onClear={() => setQuery(DEFAULT_PRODUCT_QUERY)}
          />

          {catalogIsEmpty ? (
            <EmptyState
              icon={Package}
              title="Todavía no hay productos"
              description="Cuando existan productos, van a aparecer en esta tabla."
            />
          ) : null}

          {searchHasNoResults ? (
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

      {categoriesQuery.data ? (
        <>
          <ProductFormModal
            mode="create"
            open={createOpen}
            categories={categories}
            submitting={createMutation.isPending}
            serverError={createError}
            onClose={() => {
              setCreateOpen(false);
              setCreateError(null);
            }}
            onCreate={handleCreate}
            onUpdate={async () => undefined}
          />
          <ProductFormModal
            mode="edit"
            open={editingUuid !== null && editingQuery.data !== undefined}
            categories={categories}
            product={editingQuery.data}
            submitting={updateMutation.isPending || editingQuery.isPending}
            serverError={editError}
            onClose={() => {
              setEditingUuid(null);
              setEditError(null);
            }}
            onCreate={async () => undefined}
            onUpdate={handleUpdate}
          />
        </>
      ) : null}

      {editingUuid !== null && editingQuery.isError ? (
        <ErrorState
          title="No se pudo cargar el producto"
          description={getErrorMessage(
            editingQuery.error,
            "No se pudo cargar el producto.",
          )}
          action={
            <Button
              onClick={() => {
                void editingQuery.refetch();
              }}
            >
              Reintentar
            </Button>
          }
        />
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
        loading={deleteMutation.isPending}
        onCancel={() => {
          if (!deleteMutation.isPending) {
            setDeletingProduct(null);
          }
        }}
        onConfirm={() => {
          void handleDelete();
        }}
      />
    </div>
  );
}
