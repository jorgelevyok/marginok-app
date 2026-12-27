import {
  productItemResponseSchema,
  productListResponseSchema,
  productSimulationResponseSchema,
  type CreateProduct,
  type ProductListQuery,
  type SimulateProduct,
  type UpdateProduct,
} from "@marginok/shared";
import { consumeDemoFailureHeader } from "../features/demo/demo-failure";
import { requestEmpty, requestJson } from "./http-client";

export async function listProducts(
  query: Partial<ProductListQuery>,
  signal?: AbortSignal,
) {
  return requestJson(
    {
      method: "GET",
      path: "/products",
      query: {
        search: query.search,
        category_uuid: query.category_uuid,
        margin_status: query.margin_status,
        sort_by: query.sort_by,
        sort_order: query.sort_order,
        page: query.page,
        limit: query.limit,
      },
      signal,
    },
    productListResponseSchema,
  );
}

export async function listAllProducts(signal?: AbortSignal) {
  const firstPage = await listProducts({ page: 1, limit: 100 }, signal);
  const products = [...firstPage.data];

  for (let page = 2; page <= firstPage.meta.totalPages; page += 1) {
    const nextPage = await listProducts({ page, limit: 100 }, signal);
    products.push(...nextPage.data);
  }

  return products;
}

export async function getProduct(uuid: string, signal?: AbortSignal) {
  const response = await requestJson(
    { method: "GET", path: `/products/${uuid}`, signal },
    productItemResponseSchema,
  );
  return response.data;
}

export async function createProduct(input: CreateProduct) {
  const response = await requestJson(
    { method: "POST", path: "/products", body: input },
    productItemResponseSchema,
  );
  return response.data;
}

export async function updateProduct(uuid: string, input: UpdateProduct) {
  const response = await requestJson(
    {
      method: "PATCH",
      path: `/products/${uuid}`,
      body: input,
      headers: consumeDemoFailureHeader(),
    },
    productItemResponseSchema,
  );
  return response.data;
}

export async function deleteProduct(uuid: string) {
  await requestEmpty({ method: "DELETE", path: `/products/${uuid}` });
}

export async function simulateProduct(uuid: string, input: SimulateProduct) {
  const response = await requestJson(
    {
      method: "POST",
      path: `/products/${uuid}/simulate`,
      body: input,
    },
    productSimulationResponseSchema,
  );
  return response.data;
}
