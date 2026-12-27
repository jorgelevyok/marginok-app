import {
  marginStatusSchema,
  productListQuerySchema,
  productSortBySchema,
  productSortOrderSchema,
  uuidSchema,
  type ProductListQuery,
  type ProductSortBy,
  type ProductSortOrder,
} from "@marginok/shared";
import type { MarginStatusFilter } from "../../lib/margin-status";
import {
  DEFAULT_PRODUCT_QUERY,
  toProductListQuery,
  type ProductQuery,
} from "./query-products";

export const PRODUCT_LIST_PARAM_KEYS = [
  "search",
  "category_uuid",
  "margin_status",
  "sort_by",
  "sort_order",
  "page",
  "limit",
] as const;

export type ProductListParamKey = (typeof PRODUCT_LIST_PARAM_KEYS)[number];

const searchSchema = productListQuerySchema.shape.search;
const pageSchema = productListQuerySchema.shape.page;
const limitSchema = productListQuerySchema.shape.limit;

function firstParam(
  params: URLSearchParams,
  key: ProductListParamKey,
): string | null {
  return params.get(key);
}

function parseSearch(value: string | null): string | undefined {
  if (value === null) {
    return undefined;
  }

  const parsed = searchSchema.safeParse(value);
  if (parsed.success) {
    const search = parsed.data?.trim() ?? "";
    return search.length > 0 ? search : undefined;
  }

  const trimmed = value.trim().slice(0, 160);
  return trimmed.length > 0 ? trimmed : undefined;
}

function parseCategoryUuid(value: string | null): string | undefined {
  if (value === null || value.trim().length === 0) {
    return undefined;
  }

  const parsed = uuidSchema.safeParse(value.trim());
  return parsed.success ? parsed.data : undefined;
}

function parseMarginStatus(
  value: string | null,
): ProductListQuery["margin_status"] {
  if (value === null || value.trim().length === 0) {
    return undefined;
  }

  const parsed = marginStatusSchema.safeParse(value.trim());
  return parsed.success ? parsed.data : undefined;
}

function parseSortBy(value: string | null): ProductSortBy {
  if (value === null) {
    return DEFAULT_PRODUCT_QUERY.sortBy;
  }

  const parsed = productSortBySchema.safeParse(value.trim());
  return parsed.success ? parsed.data : DEFAULT_PRODUCT_QUERY.sortBy;
}

function parseSortOrder(value: string | null): ProductSortOrder {
  if (value === null) {
    return DEFAULT_PRODUCT_QUERY.sortOrder;
  }

  const parsed = productSortOrderSchema.safeParse(value.trim());
  return parsed.success ? parsed.data : DEFAULT_PRODUCT_QUERY.sortOrder;
}

function parsePage(value: string | null): number {
  if (value === null) {
    return DEFAULT_PRODUCT_QUERY.page;
  }

  const parsed = pageSchema.safeParse(value);
  return parsed.success ? parsed.data : DEFAULT_PRODUCT_QUERY.page;
}

function parseLimit(value: string | null): number {
  if (value === null) {
    return DEFAULT_PRODUCT_QUERY.limit;
  }

  const parsed = limitSchema.safeParse(value);
  return parsed.success ? parsed.data : DEFAULT_PRODUCT_QUERY.limit;
}

export function productQueryFromListQuery(query: ProductListQuery): ProductQuery {
  return {
    search: query.search ?? "",
    categoryUuid: query.category_uuid ?? "",
    marginStatus: query.margin_status ?? "all",
    sortBy: query.sort_by,
    sortOrder: query.sort_order,
    page: query.page,
    limit: query.limit,
  };
}

export function parseProductListSearchParams(
  params: URLSearchParams,
): ProductListQuery {
  return {
    search: parseSearch(firstParam(params, "search")),
    category_uuid: parseCategoryUuid(firstParam(params, "category_uuid")),
    margin_status: parseMarginStatus(firstParam(params, "margin_status")),
    sort_by: parseSortBy(firstParam(params, "sort_by")),
    sort_order: parseSortOrder(firstParam(params, "sort_order")),
    page: parsePage(firstParam(params, "page")),
    limit: parseLimit(firstParam(params, "limit")),
  };
}

export function serializeProductListSearchParams(
  query: ProductListQuery,
): URLSearchParams {
  const params = new URLSearchParams();

  if (query.search) {
    params.set("search", query.search);
  }

  if (query.category_uuid) {
    params.set("category_uuid", query.category_uuid);
  }

  if (query.margin_status) {
    params.set("margin_status", query.margin_status);
  }

  if (query.sort_by !== DEFAULT_PRODUCT_QUERY.sortBy) {
    params.set("sort_by", query.sort_by);
  }

  if (query.sort_order !== DEFAULT_PRODUCT_QUERY.sortOrder) {
    params.set("sort_order", query.sort_order);
  }

  if (query.page !== DEFAULT_PRODUCT_QUERY.page) {
    params.set("page", String(query.page));
  }

  if (query.limit !== DEFAULT_PRODUCT_QUERY.limit) {
    params.set("limit", String(query.limit));
  }

  return params;
}

export function productListSearchParamsNeedReplace(
  current: URLSearchParams,
  canonical: URLSearchParams,
): boolean {
  if ([...current.keys()].some((key) => !isKnownParam(key))) {
    return true;
  }

  for (const key of PRODUCT_LIST_PARAM_KEYS) {
    if (current.getAll(key).length > 1) {
      return true;
    }
  }

  return current.toString() !== canonical.toString();
}

function isKnownParam(key: string): key is ProductListParamKey {
  return (PRODUCT_LIST_PARAM_KEYS as readonly string[]).includes(key);
}

export function toCanonicalProductListQuery(
  query: ProductQuery,
): ProductListQuery {
  return parseProductListSearchParams(
    serializeProductListSearchParams(toProductListQuery(query)),
  );
}

export function mergeProductListQuery(
  current: ProductListQuery,
  patch: Partial<ProductQuery>,
): ProductListQuery {
  const nextQuery: ProductQuery = {
    ...productQueryFromListQuery(current),
    ...patch,
  };

  const resetsPage =
    patch.search !== undefined ||
    patch.categoryUuid !== undefined ||
    patch.marginStatus !== undefined ||
    patch.sortBy !== undefined ||
    patch.sortOrder !== undefined ||
    patch.limit !== undefined;

  if (resetsPage && patch.page === undefined) {
    nextQuery.page = 1;
  }

  return toCanonicalProductListQuery(nextQuery);
}

export function hasActiveProductFilters(query: ProductQuery): boolean {
  return (
    query.search.trim().length > 0 ||
    query.categoryUuid.length > 0 ||
    query.marginStatus !== "all"
  );
}

export function isMarginStatusFilter(
  value: string,
): value is MarginStatusFilter {
  return value === "all" || marginStatusSchema.safeParse(value).success;
}
