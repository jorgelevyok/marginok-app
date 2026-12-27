import type { ProductListQuery } from "@marginok/shared";
import { QueryClient } from "@tanstack/react-query";
import { isAbortError, isHttpError } from "../api/http-error";

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 15_000,
        retry: (failureCount, error) => {
          if (isAbortError(error)) {
            return false;
          }

          if (isHttpError(error) && error.status !== null && error.status < 500) {
            return false;
          }

          return failureCount < 2;
        },
      },
      mutations: {
        retry: false,
      },
    },
  });
}

export const queryKeys = {
  products: ["products"] as const,
  productList: (query: ProductListQuery) =>
    [
      "products",
      "list",
      {
        search: query.search ?? "",
        category_uuid: query.category_uuid ?? "",
        margin_status: query.margin_status ?? "",
        sort_by: query.sort_by,
        sort_order: query.sort_order,
        page: query.page,
        limit: query.limit,
      },
    ] as const,
  product: (uuid: string) => ["products", "detail", uuid] as const,
  allProducts: ["products", "all"] as const,
  categories: ["categories"] as const,
  dashboard: ["dashboard", "summary"] as const,
};
