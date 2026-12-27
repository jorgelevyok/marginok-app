import { useCallback, useMemo, useRef, useState, type ReactNode } from "react";
import type { CreateProduct, UpdateProduct } from "@marginok/shared";
import {
  CatalogMemoryError,
  createMemoryCatalog,
  createProductInMemory,
  deleteProductInMemory,
  updateProductInMemory,
  type MemoryCatalog,
} from "./catalog-memory";
import { CatalogContext, type CatalogContextValue } from "./catalog-context";

interface CatalogProviderProps {
  children: ReactNode;
  initialCatalog?: MemoryCatalog;
}

export function CatalogProvider({
  children,
  initialCatalog,
}: CatalogProviderProps) {
  const [catalog, setCatalog] = useState<MemoryCatalog>(() =>
    createMemoryCatalog(initialCatalog),
  );
  const catalogRef = useRef(catalog);

  const commit = useCallback((next: MemoryCatalog) => {
    catalogRef.current = next;
    setCatalog(next);
  }, []);

  const retry = useCallback(() => {
    commit(createMemoryCatalog(initialCatalog));
  }, [commit, initialCatalog]);

  const createProduct = useCallback(
    async (input: CreateProduct) => {
      const next = createProductInMemory(catalogRef.current, input);
      const created = next.products.at(-1);

      if (!created) {
        throw new CatalogMemoryError("No se pudo crear el producto");
      }

      commit(next);
      return created;
    },
    [commit],
  );

  const updateProduct = useCallback(
    async (uuid: string, input: UpdateProduct) => {
      const next = updateProductInMemory(catalogRef.current, uuid, input);
      const updated = next.products.find((product) => product.uuid === uuid);

      if (!updated) {
        throw new CatalogMemoryError("No se pudo actualizar el producto");
      }

      commit(next);
      return updated;
    },
    [commit],
  );

  const deleteProduct = useCallback(
    async (uuid: string) => {
      commit(deleteProductInMemory(catalogRef.current, uuid));
    },
    [commit],
  );

  const value = useMemo<CatalogContextValue>(
    () => ({
      status: "success",
      products: catalog.products,
      categories: catalog.categories,
      retry,
      createProduct,
      updateProduct,
      deleteProduct,
    }),
    [
      catalog.categories,
      catalog.products,
      createProduct,
      deleteProduct,
      retry,
      updateProduct,
    ],
  );

  return (
    <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>
  );
}
