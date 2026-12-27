import { QueryClient } from "@tanstack/react-query";
import { isHttpError } from "../api/http-error";

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 15_000,
        retry: (failureCount, error) => {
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
  productList: (query: unknown) => ["products", "list", query] as const,
  product: (uuid: string) => ["products", "detail", uuid] as const,
  allProducts: ["products", "all"] as const,
  categories: ["categories"] as const,
  dashboard: ["dashboard", "summary"] as const,
};
