import type {
  ProductListQuery,
  ProductSortBy,
  ProductSortOrder,
} from "@marginok/shared";
import type {
  PaginationMeta,
  Product,
  ProductListResponse,
} from "../../api/contracts";
import {
  getProductMarginStatus,
  type MarginStatusFilter,
} from "../../lib/margin-status";

export type ProductQuery = {
  search: string;
  categoryUuid: string;
  marginStatus: MarginStatusFilter;
  sortBy: ProductSortBy;
  sortOrder: ProductSortOrder;
  page: number;
  limit: number;
};

export const DEFAULT_PRODUCT_QUERY: ProductQuery = {
  search: "",
  categoryUuid: "",
  marginStatus: "all",
  sortBy: "name",
  sortOrder: "asc",
  page: 1,
  limit: 10,
};

export function toProductListQuery(query: ProductQuery): ProductListQuery {
  const search = query.search.trim();

  return {
    search: search.length > 0 ? search : undefined,
    category_uuid: query.categoryUuid.length > 0 ? query.categoryUuid : undefined,
    margin_status: query.marginStatus === "all" ? undefined : query.marginStatus,
    sort_by: query.sortBy,
    sort_order: query.sortOrder,
    page: query.page,
    limit: query.limit,
  };
}

function compareText(left: string, right: string): number {
  return left.localeCompare(right, "es-AR", { sensitivity: "base" });
}

function compareNumber(left: string, right: string): number {
  return Number(left) - Number(right);
}

function compareProducts(
  left: Product,
  right: Product,
  sortBy: ProductSortBy,
): number {
  switch (sortBy) {
    case "sku":
      return compareText(left.sku, right.sku);
    case "cost":
      return compareNumber(left.cost, right.cost);
    case "sale_price":
      return compareNumber(left.sale_price, right.sale_price);
    case "target_margin":
      return compareNumber(left.target_margin, right.target_margin);
    case "created_at":
      return compareText(left.created_at, right.created_at);
    case "name":
    default:
      return compareText(left.name, right.name);
  }
}

export function filterProducts(
  products: readonly Product[],
  query: Pick<
    ProductQuery,
    "search" | "categoryUuid" | "marginStatus" | "sortBy" | "sortOrder"
  >,
): Product[] {
  const search = query.search.trim().toLocaleLowerCase("es-AR");

  const filtered = products.filter((product) => {
    const matchesSearch =
      search.length === 0 ||
      product.name.toLocaleLowerCase("es-AR").includes(search) ||
      product.sku.toLocaleLowerCase("es-AR").includes(search);
    const matchesCategory =
      query.categoryUuid.length === 0 ||
      product.category.uuid === query.categoryUuid;
    const matchesMargin =
      query.marginStatus === "all" ||
      getProductMarginStatus(product) === query.marginStatus;

    return matchesSearch && matchesCategory && matchesMargin;
  });

  return filtered.sort((left, right) => {
    const result = compareProducts(left, right, query.sortBy);
    return query.sortOrder === "desc" ? -result : result;
  });
}

export function paginateProducts(
  products: readonly Product[],
  page: number,
  limit: number,
): ProductListResponse {
  const total = products.length;
  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
  const currentPage = totalPages === 0 ? 1 : Math.min(Math.max(page, 1), totalPages);
  const start = (currentPage - 1) * limit;

  const meta: PaginationMeta = {
    page: currentPage,
    limit,
    total,
    totalPages,
  };

  return {
    data: products.slice(start, start + limit),
    meta,
  };
}

export function queryProducts(
  products: readonly Product[],
  query: ProductQuery,
): ProductListResponse {
  return paginateProducts(filterProducts(products, query), query.page, query.limit);
}
