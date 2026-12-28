import type { APIRequestContext } from "@playwright/test";
import { E2E_API_URL } from "./env";

export type ProductPayload = {
  uuid: string;
  name: string;
  sku: string;
  cost: string;
  sale_price: string;
  target_margin: string;
  profit: string;
  current_margin: string | null;
  suggested_price: string | null;
  category: { uuid: string; name: string };
};

export type ProductListPayload = {
  data: ProductPayload[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function readProduct(value: unknown): ProductPayload {
  if (!isRecord(value) || !isRecord(value.data)) {
    throw new Error("La API no devolvió un producto.");
  }

  const data = value.data;
  if (
    typeof data.uuid !== "string" ||
    typeof data.name !== "string" ||
    typeof data.sku !== "string" ||
    typeof data.cost !== "string" ||
    typeof data.sale_price !== "string" ||
    typeof data.target_margin !== "string" ||
    typeof data.profit !== "string"
  ) {
    throw new Error("El producto de la API no tiene el formato esperado.");
  }

  return data as ProductPayload;
}

export async function getProduct(
  request: APIRequestContext,
  uuid: string,
): Promise<{ status: number; product: ProductPayload | null; message: unknown }> {
  const response = await request.get(`${E2E_API_URL}/products/${uuid}`);
  const body: unknown = await response.json().catch(() => null);

  if (response.status() === 404) {
    return {
      status: 404,
      product: null,
      message: isRecord(body) ? body.message : null,
    };
  }

  return {
    status: response.status(),
    product: readProduct(body),
    message: null,
  };
}

export async function findProductBySku(
  request: APIRequestContext,
  sku: string,
): Promise<ProductPayload> {
  const response = await request.get(`${E2E_API_URL}/products`, {
    params: { search: sku, limit: 20 },
  });
  const body: unknown = await response.json();

  if (!isRecord(body) || !Array.isArray(body.data)) {
    throw new Error("La API no devolvió un listado de productos.");
  }

  const match = body.data.find(
    (item): item is ProductPayload =>
      isRecord(item) && item.sku === sku && typeof item.uuid === "string",
  );

  if (!match) {
    throw new Error(`No se encontró el producto con SKU ${sku}.`);
  }

  return match;
}

export async function listProducts(
  request: APIRequestContext,
  params: Record<string, string | number> = {},
): Promise<ProductListPayload> {
  const response = await request.get(`${E2E_API_URL}/products`, { params });
  const body: unknown = await response.json();

  if (
    !isRecord(body) ||
    !Array.isArray(body.data) ||
    !isRecord(body.meta) ||
    typeof body.meta.total !== "number"
  ) {
    throw new Error("La API no devolvió un listado válido.");
  }

  return body as ProductListPayload;
}

export async function createProduct(
  request: APIRequestContext,
  payload: Record<string, unknown>,
): Promise<ProductPayload> {
  const response = await request.post(`${E2E_API_URL}/products`, {
    data: payload,
  });

  if (response.status() !== 201) {
    throw new Error(`No se pudo crear el producto: HTTP ${response.status()}`);
  }

  return readProduct(await response.json());
}

export function readValidationMessages(body: unknown): string[] {
  if (!isRecord(body)) {
    throw new Error("La API no devolvió un cuerpo de error.");
  }

  if (typeof body.message === "string") {
    return [body.message];
  }

  if (Array.isArray(body.message)) {
    return body.message.filter((item): item is string => typeof item === "string");
  }

  throw new Error("La API no devolvió mensajes de validación.");
}
