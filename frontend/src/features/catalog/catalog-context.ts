import { createContext, useContext } from "react";
import type { CreateProduct, UpdateProduct } from "@marginok/shared";
import type { Product } from "../../api/contracts";
import type { CatalogState } from "./catalog-state";

export type CatalogContextValue = CatalogState & {
  retry: () => void;
  createProduct: (input: CreateProduct) => Promise<Product>;
  updateProduct: (uuid: string, input: UpdateProduct) => Promise<Product>;
  deleteProduct: (uuid: string) => Promise<void>;
};

export const CatalogContext = createContext<CatalogContextValue | null>(null);

export function useCatalog(): CatalogContextValue {
  const context = useContext(CatalogContext);

  if (!context) {
    throw new Error("useCatalog debe usarse dentro de CatalogProvider");
  }

  return context;
}
