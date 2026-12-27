import { useCallback, useState } from "react";
import type { Category, Product } from "../../api/contracts";
import { getFixtureCatalog } from "./catalog-source";

export type CatalogState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | {
      status: "success";
      products: readonly Product[];
      categories: readonly Category[];
    };

export function useCatalog(): CatalogState & { retry: () => void } {
  const [state, setState] = useState<CatalogState>(() => ({
    status: "success",
    ...getFixtureCatalog(),
  }));

  const retry = useCallback(() => {
    setState({
      status: "success",
      ...getFixtureCatalog(),
    });
  }, []);

  return { ...state, retry };
}
