import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Package } from "lucide-react";
import type { CreateProduct, ProductSortBy, UpdateProduct } from "@marginok/shared";
import {
  Button,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  BusyOverlay,
  LoadingState,
  NoResultsState,
  PageHeader,
  Pagination,
  Skeleton,
} from "../../components/ui";
import { getErrorMessage, isAbortError } from "../../api/http-error";
import { useDebouncedSearch } from "../../hooks/use-debounced-search";
import { useCategoriesQuery } from "../categories/use-categories";
import { useToast } from "../notifications/toast-context";
import { ProductFormModal } from "./ProductFormModal";
import { ProductTable, type ProductAction } from "./ProductTable";
import { ProductToolbar } from "./ProductToolbar";
import { hasActiveProductFilters } from "./product-list-params";
import {
  useCreateProduct,
  useDeleteProduct,
  useProductQuery,
  useProductsQuery,
  useUpdateProduct,
} from "./use-products";
import { useProductFilters } from "./use-product-filters";
import styles from "./ProductsView.module.css";
import type { Product } from "../../api/contracts";
import {
  applyProductPatchToFormValues,
  type ProductFormValues,
} from "./product-form-values";
import { isProductUpdatePending } from "./product-update-lock";
import { productUpdateLiveMessage } from "./product-update-status";
import { useProductUpdatePhase } from "./use-product-update-status";

export function ProductsView() {
  const { notify } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const {
    query,
    listQuery,
    updateFilters,
    setPage,
    setLimit,
    resetFilters,
    clampPage,
  } = useProductFilters();
  const [createOpen, setCreateOpen] = useState(false);
  const [editingUuid, setEditingUuid] = useState<string | null>(null);
  const [deletingProduct, setDeletingProduct] = useState<Product | null>(null);
  const [createError, setCreateError] = useState<string | null>(null);
  const [editError, setEditError] = useState<string | null>(null);
  const [retryProduct, setRetryProduct] = useState<Product | null>(null);
  const [retryFormValues, setRetryFormValues] =
    useState<ProductFormValues | null>(null);
  const [retryFormKey, setRetryFormKey] = useState(0);
  const [statusProduct, setStatusProduct] = useState<Product | null>(null);

  const search = useDebouncedSearch(
    query.search,
    (value) => {
      updateFilters({ search: value });
    },
    300,
    location.key,
  );

  const productsQuery = useProductsQuery(listQuery);
  const categoriesQuery = useCategoriesQuery();
  const editingQuery = useProductQuery(editingUuid ?? undefined);
  const createMutation = useCreateProduct();
  const updateMutation = useUpdateProduct();
  const deleteMutation = useDeleteProduct();

  const handleSort = (sortBy: ProductSortBy) => {
    updateFilters({
      sortBy,
      sortOrder:
        query.sortBy === sortBy && query.sortOrder === "asc" ? "desc" : "asc",
    });
  };

  const clearFilters = () => {
    search.resetToCommitted();
    resetFilters();
  };

  useEffect(() => {
    if (!productsQuery.data || productsQuery.isPlaceholderData) {
      return;
    }

    clampPage(productsQuery.data.meta.totalPages);
  }, [clampPage, productsQuery.data, productsQuery.isPlaceholderData]);

  const openAction = (action: ProductAction, product: Product) => {
    if (action === "edit") {
      if (isProductUpdatePending(product.uuid)) {
        return;
      }

      setEditError(null);
      setRetryProduct(null);
      setRetryFormValues(null);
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
    if (!editingUuid || isProductUpdatePending(editingUuid)) {
      return;
    }

    const uuid = editingUuid;
    const current =
      retryProduct ??
      editingQuery.data ??
      productsQuery.data?.data.find((product) => product.uuid === uuid);

    setEditError(null);
    setStatusProduct(current ?? null);
    setEditingUuid(null);
    setRetryProduct(null);
    setRetryFormValues(null);

    try {
      await updateMutation.mutateAsync({ uuid, input });
      notify("success", "Producto actualizado correctamente.");
    } catch (error) {
      const detail = getErrorMessage(
        error,
        "No se pudo actualizar el producto.",
      );
      if (current) {
        setRetryProduct(current);
        setRetryFormValues(applyProductPatchToFormValues(current, input));
        setRetryFormKey((value) => value + 1);
        setEditingUuid(uuid);
        setStatusProduct(current);
      }
      setEditError(detail);
      notify(
        "error",
        `No se pudo actualizar el producto. Se restauraron los valores anteriores. ${detail}`,
      );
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

  const productsError =
    productsQuery.error && !isAbortError(productsQuery.error)
      ? productsQuery.error
      : null;
  const categoriesError =
    categoriesQuery.error && !isAbortError(categoriesQuery.error)
      ? categoriesQuery.error
      : null;
  const isInitialLoading =
    (productsQuery.isPending && !productsQuery.data) ||
    (categoriesQuery.isPending && !categoriesQuery.data);
  const loadError = productsError ?? categoriesError;
  const result = productsQuery.data;
  const categories = categoriesQuery.data ?? [];
  const filtersAreActive = hasActiveProductFilters({
    ...query,
    search: search.isPending ? search.draft : query.search,
  });
  const catalogIsEmpty =
    result !== undefined &&
    result.meta.total === 0 &&
    !filtersAreActive &&
    !productsQuery.isPlaceholderData;
  const searchHasNoResults =
    result !== undefined &&
    result.meta.total === 0 &&
    filtersAreActive &&
    !productsQuery.isPlaceholderData &&
    !search.isPending;
  const searchIsActive =
    (search.isPending ? search.draft : query.search).trim().length > 0;
  const categoriesAreEmpty =
    categoriesQuery.data !== undefined && categoriesQuery.data.length === 0;
  const isUpdatingResults =
    productsQuery.isFetching || productsQuery.isPlaceholderData;
  const isMutating =
    createMutation.isPending ||
    updateMutation.isPending ||
    deleteMutation.isPending;
  const isBusy = search.isPending || isUpdatingResults || isMutating;
  const busyLabel = createMutation.isPending
    ? "Creando producto..."
    : updateMutation.isPending
      ? "Guardando cambios..."
      : deleteMutation.isPending
        ? "Eliminando producto..."
        : search.isPending
          ? "Buscando productos..."
          : "Actualizando productos...";
  const toolbarQuery = { ...query, search: search.draft };

  return (
    <div className={styles.page}>
      <PageHeader
        title="Productos"
        description="Administrá costos, precios de venta y márgenes de ganancia."
        actions={
          <Button onClick={() => setCreateOpen(true)}>Nuevo producto</Button>
        }
      />

      {search.isPending ? (
        <p className={styles.sessionNote}>Búsqueda pendiente...</p>
      ) : null}

      {isInitialLoading ? (
        <LoadingState label="Cargando productos">
          <div className={styles.skeleton}>
            <Skeleton height="36px" />
            <Skeleton height="280px" />
          </div>
        </LoadingState>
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

      {loadError && result ? (
        <ErrorState
          title="No se pudieron cargar los productos"
          description={getErrorMessage(
            loadError,
            "No se pudieron cargar los productos.",
          )}
          action={<Button onClick={retry}>Reintentar</Button>}
        />
      ) : null}

      {result && categoriesQuery.data && !loadError ? (
        <>
          {productsQuery.isPlaceholderData ? (
            <p className={styles.sessionNote} role="status">
              Actualizando resultados. Los valores visibles corresponden a la
              consulta anterior.
            </p>
          ) : productsQuery.isFetching ? (
            <p className={styles.sessionNote}>Actualizando productos...</p>
          ) : null}

          <ProductUpdateLiveRegion product={statusProduct} />

          {categoriesAreEmpty ? (
            <EmptyState
              icon={Package}
              title="No hay categorías disponibles"
              description="Sin categorías no se pueden crear ni clasificar productos."
            />
          ) : null}

          <ProductToolbar
            query={toolbarQuery}
            categories={categories}
            resultCount={result.meta.total}
            onQueryChange={updateFilters}
            onSearchChange={search.setSearch}
            onClear={clearFilters}
            busy={isBusy}
            busyLabel={busyLabel}
          />

          {catalogIsEmpty ? (
            <EmptyState
              icon={Package}
              title="Todavía no hay productos"
              description="Cuando existan productos, van a aparecer en esta tabla."
              action={
                <Button onClick={() => setCreateOpen(true)}>
                  Crear primer producto
                </Button>
              }
            />
          ) : null}

          {searchHasNoResults ? (
            <NoResultsState
              title={
                searchIsActive
                  ? "No hay resultados para esa búsqueda"
                  : "No hay productos con esos filtros"
              }
              description={
                searchIsActive
                  ? "Probá con otro nombre o SKU."
                  : "Probá con otra categoría o estado del margen."
              }
              action={
                <Button variant="secondary" onClick={clearFilters}>
                  Limpiar filtros
                </Button>
              }
            />
          ) : null}

          {result.data.length > 0 ? (
            <div className={styles.results} aria-busy={isBusy || undefined}>
              {isBusy ? <BusyOverlay label={busyLabel} /> : null}
              <ProductTable
                products={result.data}
                sortBy={query.sortBy}
                sortOrder={query.sortOrder}
                onSort={handleSort}
                onAction={openAction}
              />
              <Pagination
                meta={result.meta}
                onPageChange={(page) => {
                  if (!productsQuery.isPlaceholderData) {
                    setPage(page);
                  }
                }}
                onLimitChange={(limit) => {
                  if (!productsQuery.isPlaceholderData) {
                    setLimit(limit);
                  }
                }}
              />
            </div>
          ) : isBusy ? (
            <div className={styles.results}>
              <BusyOverlay label={busyLabel} />
            </div>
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
            open={editingUuid !== null && !editingQuery.isError}
            categories={categories}
            product={retryProduct ?? editingQuery.data}
            initialValues={retryFormValues ?? undefined}
            formKey={`${editingUuid ?? "edit"}-${retryFormKey}`}
            submitting={
              editingUuid !== null && isProductUpdatePending(editingUuid)
            }
            serverError={editError}
            onClose={() => {
              setEditingUuid(null);
              setEditError(null);
              setRetryProduct(null);
              setRetryFormValues(null);
            }}
            onCreate={async () => undefined}
            onUpdate={handleUpdate}
          />
        </>
      ) : null}

      {editingUuid !== null &&
      editingQuery.isError &&
      !isAbortError(editingQuery.error) ? (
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

function ProductUpdateLiveRegion({ product }: { product: Product | null }) {
  const phase = useProductUpdatePhase(product?.uuid ?? "");
  const message = product
    ? productUpdateLiveMessage(phase, product.name)
    : null;

  return (
    <p className={styles.sessionNote} aria-live="polite">
      {message}
    </p>
  );
}
