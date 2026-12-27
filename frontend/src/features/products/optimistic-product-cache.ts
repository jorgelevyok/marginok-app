import {
  buildDashboardSummary,
  calculateProductMetrics,
  updateProductSchema,
  type UpdateProduct,
} from "@marginok/shared";
import type { QueryClient, QueryKey } from "@tanstack/react-query";
import type {
  Category,
  DashboardSummary,
  Product,
  ProductListResponse,
} from "../../api/contracts";
import { queryKeys } from "../../app/query-client";

export const ALL_PRODUCTS_QUERY_KEY = [...queryKeys.products, "all"] as const;

export type ProductCacheSnapshot = {
  uuid: string;
  lists: Array<{ queryKey: QueryKey; product: Product | undefined }>;
  detail: Product | undefined;
  allProducts: Product[] | undefined;
  dashboard: DashboardSummary | undefined;
  dashboardRebuilt: boolean;
};

function isProductListResponse(value: unknown): value is ProductListResponse {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  return "data" in value && "meta" in value && Array.isArray(value.data);
}

function isProductArray(value: unknown): value is Product[] {
  return Array.isArray(value);
}

export function findCachedProduct(
  queryClient: QueryClient,
  uuid: string,
): Product | undefined {
  const detail = queryClient.getQueryData<Product>(queryKeys.product(uuid));
  if (detail) {
    return detail;
  }

  const allProducts = queryClient.getQueryData<Product[]>(ALL_PRODUCTS_QUERY_KEY);
  const fromAll = allProducts?.find((product) => product.uuid === uuid);
  if (fromAll) {
    return fromAll;
  }

  const lists = queryClient.getQueriesData<ProductListResponse>({
    queryKey: queryKeys.products,
  });

  for (const [, data] of lists) {
    if (!isProductListResponse(data)) {
      continue;
    }

    const match = data.data.find((product) => product.uuid === uuid);
    if (match) {
      return match;
    }
  }

  return undefined;
}

export function buildOptimisticProduct(
  current: Product,
  input: UpdateProduct,
  categories: readonly Category[] | undefined,
): Product {
  const parsed = updateProductSchema.parse(input);
  const nextCategoryUuid = parsed.category_uuid ?? current.category.uuid;
  const nextCategory =
    categories?.find((category) => category.uuid === nextCategoryUuid) ??
    current.category;
  const cost = parsed.cost ?? current.cost;
  const salePrice = parsed.sale_price ?? current.sale_price;
  const targetMargin = parsed.target_margin ?? current.target_margin;
  const metrics = calculateProductMetrics({
    cost,
    salePrice,
    targetMargin,
  });

  return {
    ...current,
    name: parsed.name ?? current.name,
    sku: parsed.sku ?? current.sku,
    cost,
    sale_price: salePrice,
    target_margin: targetMargin,
    ...metrics,
    category: { uuid: nextCategory.uuid, name: nextCategory.name },
  };
}

function replaceProduct(
  products: readonly Product[],
  next: Product,
): Product[] {
  return products.map((product) =>
    product.uuid === next.uuid ? next : product,
  );
}

function restoreProduct(
  products: readonly Product[],
  uuid: string,
  previous: Product | undefined,
): Product[] {
  if (!previous) {
    return products.filter((product) => product.uuid !== uuid);
  }

  return products.map((product) => (product.uuid === uuid ? previous : product));
}

export function snapshotProductCaches(
  queryClient: QueryClient,
  uuid: string,
): ProductCacheSnapshot {
  const lists = queryClient
    .getQueriesData<ProductListResponse>({ queryKey: ["products", "list"] })
    .flatMap(([queryKey, data]) => {
      if (!isProductListResponse(data)) {
        return [];
      }

      return [
        {
          queryKey,
          product: data.data.find((product) => product.uuid === uuid),
        },
      ];
    });

  return {
    uuid,
    lists,
    detail: queryClient.getQueryData<Product>(queryKeys.product(uuid)),
    allProducts: queryClient.getQueryData<Product[]>(ALL_PRODUCTS_QUERY_KEY),
    dashboard: queryClient.getQueryData<DashboardSummary>(queryKeys.dashboard),
    dashboardRebuilt: false,
  };
}

export function writeProductToCaches(
  queryClient: QueryClient,
  product: Product,
): boolean {
  queryClient.setQueryData<Product>(queryKeys.product(product.uuid), product);

  const lists = queryClient.getQueriesData<ProductListResponse>({
    queryKey: ["products", "list"],
  });

  for (const [queryKey, data] of lists) {
    if (!isProductListResponse(data)) {
      continue;
    }

    if (!data.data.some((item) => item.uuid === product.uuid)) {
      continue;
    }

    queryClient.setQueryData<ProductListResponse>(queryKey, {
      ...data,
      data: replaceProduct(data.data, product),
    });
  }

  const allProducts = queryClient.getQueryData(ALL_PRODUCTS_QUERY_KEY);
  if (isProductArray(allProducts)) {
    const nextAll = replaceProduct(allProducts, product);
    queryClient.setQueryData(ALL_PRODUCTS_QUERY_KEY, nextAll);

    if (queryClient.getQueryData(queryKeys.dashboard) !== undefined) {
      queryClient.setQueryData(
        queryKeys.dashboard,
        buildDashboardSummary(nextAll),
      );
      return true;
    }
  }

  return false;
}

export function restoreProductCaches(
  queryClient: QueryClient,
  snapshot: ProductCacheSnapshot,
): void {
  if (snapshot.detail) {
    queryClient.setQueryData(queryKeys.product(snapshot.uuid), snapshot.detail);
  }

  for (const list of snapshot.lists) {
    const current = queryClient.getQueryData<ProductListResponse>(list.queryKey);
    if (!isProductListResponse(current)) {
      continue;
    }

    queryClient.setQueryData<ProductListResponse>(list.queryKey, {
      ...current,
      data: restoreProduct(current.data, snapshot.uuid, list.product),
    });
  }

  const currentAll = queryClient.getQueryData(ALL_PRODUCTS_QUERY_KEY);
  if (isProductArray(currentAll) && snapshot.allProducts) {
    const previous = snapshot.allProducts.find(
      (product) => product.uuid === snapshot.uuid,
    );
    const restoredAll = restoreProduct(currentAll, snapshot.uuid, previous);
    queryClient.setQueryData(ALL_PRODUCTS_QUERY_KEY, restoredAll);

    if (snapshot.dashboardRebuilt) {
      queryClient.setQueryData(
        queryKeys.dashboard,
        buildDashboardSummary(restoredAll),
      );
    }
  } else if (snapshot.dashboardRebuilt && snapshot.dashboard) {
    queryClient.setQueryData(queryKeys.dashboard, snapshot.dashboard);
  }
}
