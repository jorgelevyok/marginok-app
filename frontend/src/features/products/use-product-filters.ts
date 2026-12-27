import { useEffect, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import type { ProductListQuery } from "@marginok/shared";
import {
  mergeProductListQuery,
  parseProductListSearchParams,
  productListSearchParamsNeedReplace,
  productQueryFromListQuery,
  serializeProductListSearchParams,
} from "./product-list-params";
import { DEFAULT_PRODUCT_QUERY, type ProductQuery } from "./query-products";

type UpdateOptions = {
  replace?: boolean;
};

export function useProductFilters() {
  const [searchParams, setSearchParams] = useSearchParams();
  const listQuery = useMemo(
    () => parseProductListSearchParams(searchParams),
    [searchParams],
  );
  const query = useMemo(
    () => productQueryFromListQuery(listQuery),
    [listQuery],
  );
  const canonicalParams = useMemo(
    () => serializeProductListSearchParams(listQuery),
    [listQuery],
  );

  useEffect(() => {
    if (!productListSearchParamsNeedReplace(searchParams, canonicalParams)) {
      return;
    }

    setSearchParams(canonicalParams, { replace: true });
  }, [canonicalParams, searchParams, setSearchParams]);

  const writeQuery = (next: ProductListQuery, options?: UpdateOptions) => {
    const nextParams = serializeProductListSearchParams(next);
    if (nextParams.toString() === canonicalParams.toString()) {
      return;
    }

    setSearchParams(nextParams, { replace: options?.replace === true });
  };

  const updateFilters = (
    patch: Partial<ProductQuery>,
    options?: UpdateOptions,
  ) => {
    writeQuery(mergeProductListQuery(listQuery, patch), options);
  };

  return {
    query,
    listQuery,
    updateFilters,
    setPage: (page: number, options?: UpdateOptions) => {
      updateFilters({ page }, options);
    },
    setLimit: (limit: number) => {
      updateFilters({ limit, page: 1 });
    },
    setSort: (sortBy: ProductQuery["sortBy"], sortOrder: ProductQuery["sortOrder"]) => {
      updateFilters({ sortBy, sortOrder, page: 1 });
    },
    resetFilters: () => {
      writeQuery(mergeProductListQuery(listQuery, DEFAULT_PRODUCT_QUERY));
    },
    clampPage: (totalPages: number) => {
      if (totalPages <= 0 && listQuery.page !== 1) {
        writeQuery({ ...listQuery, page: 1 }, { replace: true });
        return;
      }

      if (totalPages > 0 && listQuery.page > totalPages) {
        writeQuery({ ...listQuery, page: totalPages }, { replace: true });
      }
    },
  };
}
