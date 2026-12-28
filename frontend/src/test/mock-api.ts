import {
  buildDashboardSummary,
  calculateCostSimulation,
  calculateProductMetrics,
  createProductSchema,
  simulateProductSchema,
  updateProductSchema,
  type CreateProduct,
  type ProductResponse,
  type UpdateProduct,
} from "@marginok/shared";
import type { Category, Product } from "../api/contracts";
import { HttpError } from "../api/http-error";
import {
  resetHttpTransport,
  setHttpTransport,
  type HttpRequestConfig,
  type HttpResponse,
} from "../api/http-client";
import { CATEGORY_FIXTURES, PRODUCT_FIXTURES } from "../fixtures/catalog";
import {
  DEFAULT_PRODUCT_QUERY,
  queryProducts,
  type ProductQuery,
} from "../features/products/query-products";
import type { MarginStatusFilter } from "../lib/margin-status";

type MockCatalog = {
  products: Product[];
  categories: Category[];
};

let catalog: MockCatalog = createCatalog();

type PatchHold = {
  promise: Promise<void>;
  resolve: () => void;
  reject: (error: unknown) => void;
};

let patchHold: PatchHold | null = null;
let pendingCreateHold: PatchHold | null = null;
let detailHold: PatchHold | null = null;
let dashboardHold: PatchHold | null = null;
let patchFailure: {
  status: number | null;
  message: string;
  kind: "http" | "network";
} | null = null;
let patchResponseOverride: Product | null = null;

type ListHold = {
  search: string | undefined;
  ignoreAbort: boolean;
  started: boolean;
  promise: Promise<void>;
  resolve: () => void;
  reject: (error: unknown) => void;
  failure: {
    status: number | null;
    message: string;
    kind: "http" | "network";
  } | null;
};

const listHolds: ListHold[] = [];
const startedListSearches: string[] = [];
const abortedListSearches: string[] = [];

function createCatalog(
  products: readonly Product[] = PRODUCT_FIXTURES,
  categories: readonly Category[] = CATEGORY_FIXTURES,
): MockCatalog {
  return {
    products: products.map((product) => ({ ...product, category: { ...product.category } })),
    categories: categories.map((category) => ({ ...category })),
  };
}

function json(status: number, data: unknown): HttpResponse {
  return { status, data };
}

function fail(status: number, messages: readonly string[]): never {
  throw new HttpError(messages[0] ?? "La solicitud fue rechazada.", {
    status,
    messages,
    kind: "http",
  });
}

function readString(value: unknown): string | undefined {
  if (typeof value === "number") {
    return String(value);
  }

  if (typeof value === "string" && value.trim().length > 0) {
    return value;
  }

  return undefined;
}

function toListQuery(config: HttpRequestConfig): ProductQuery {
  const query = config.query ?? {};
  const marginStatus = readString(query.margin_status);

  return {
    ...DEFAULT_PRODUCT_QUERY,
    search: readString(query.search) ?? "",
    categoryUuid: readString(query.category_uuid) ?? "",
    marginStatus: (marginStatus as MarginStatusFilter | undefined) ?? "all",
    sortBy:
      (readString(query.sort_by) as ProductQuery["sortBy"] | undefined) ??
      DEFAULT_PRODUCT_QUERY.sortBy,
    sortOrder:
      (readString(query.sort_order) as ProductQuery["sortOrder"] | undefined) ??
      DEFAULT_PRODUCT_QUERY.sortOrder,
    page: Number(readString(query.page) ?? DEFAULT_PRODUCT_QUERY.page),
    limit: Number(readString(query.limit) ?? 20),
  };
}

function findProduct(uuid: string): Product {
  const product = catalog.products.find((item) => item.uuid === uuid);
  if (!product) {
    fail(404, ["El producto no existe"]);
  }

  return product;
}

function findCategory(uuid: string): Category {
  const category = catalog.categories.find((item) => item.uuid === uuid);
  if (!category) {
    fail(404, ["La categoría no existe"]);
  }

  return category;
}

function assertUniqueSku(sku: string, currentUuid?: string): void {
  const duplicated = catalog.products.some(
    (product) => product.sku === sku && product.uuid !== currentUuid,
  );

  if (duplicated) {
    fail(409, ["Ya existe un producto con ese SKU"]);
  }
}

function toProduct(
  uuid: string,
  input: {
    name: string;
    sku: string;
    category_uuid: string;
    cost: string;
    sale_price: string;
    target_margin: string;
  },
  timestamps: { created_at: string; updated_at: string },
): ProductResponse {
  const category = findCategory(input.category_uuid);
  const metrics = calculateProductMetrics({
    cost: input.cost,
    salePrice: input.sale_price,
    targetMargin: input.target_margin,
  });

  return {
    uuid,
    name: input.name,
    sku: input.sku,
    cost: input.cost,
    sale_price: input.sale_price,
    target_margin: input.target_margin,
    ...metrics,
    category: { uuid: category.uuid, name: category.name },
    created_at: timestamps.created_at,
    updated_at: timestamps.updated_at,
  };
}

function createProduct(body: unknown): HttpResponse {
  const parsed = createProductSchema.safeParse(body);
  if (!parsed.success) {
    fail(
      400,
      parsed.error.issues.map((issue) => issue.message),
    );
  }

  const input: CreateProduct = parsed.data;
  findCategory(input.category_uuid);
  assertUniqueSku(input.sku);

  const now = new Date().toISOString();
  const product = toProduct(crypto.randomUUID(), input, {
    created_at: now,
    updated_at: now,
  });
  catalog.products.push(product);
  return json(201, { data: product });
}

function updateProduct(uuid: string, body: unknown): HttpResponse {
  const current = findProduct(uuid);
  const parsed = updateProductSchema.safeParse(body);
  if (!parsed.success) {
    fail(
      400,
      parsed.error.issues.map((issue) => issue.message),
    );
  }

  const patch: UpdateProduct = parsed.data;
  const nextCategoryUuid = patch.category_uuid ?? current.category.uuid;
  findCategory(nextCategoryUuid);

  if (patch.sku) {
    assertUniqueSku(patch.sku, uuid);
  }

  const updated = toProduct(
    uuid,
    {
      name: patch.name ?? current.name,
      sku: patch.sku ?? current.sku,
      category_uuid: nextCategoryUuid,
      cost: patch.cost ?? current.cost,
      sale_price: patch.sale_price ?? current.sale_price,
      target_margin: patch.target_margin ?? current.target_margin,
    },
    {
      created_at: current.created_at,
      updated_at: new Date().toISOString(),
    },
  );

  catalog.products = catalog.products.map((product) =>
    product.uuid === uuid ? updated : product,
  );
  return json(200, { data: updated });
}

async function mockTransport(config: HttpRequestConfig): Promise<HttpResponse> {
  if (config.signal?.aborted) {
    throw new DOMException("The operation was aborted.", "AbortError");
  }

  if (config.method === "GET" && config.path === "/categories") {
    return json(200, { data: catalog.categories });
  }

  if (config.method === "GET" && config.path === "/dashboard/summary") {
    if (dashboardHold) {
      const hold = dashboardHold;
      dashboardHold = null;
      await hold.promise;
    }

    return json(200, { data: buildDashboardSummary(catalog.products) });
  }

  if (config.method === "GET" && config.path === "/products") {
    const search = readString(config.query?.search);
    startedListSearches.push(search ?? "");
    const hold = takeListHold(search);

    if (hold) {
      hold.started = true;
      await waitForListHold(hold, config.signal, search ?? "");
      if (hold.failure) {
        throw new HttpError(hold.failure.message, {
          status: hold.failure.status,
          messages: [hold.failure.message],
          kind: hold.failure.kind,
        });
      }
    }

    return json(200, queryProducts(catalog.products, toListQuery(config)));
  }

  if (config.method === "POST" && config.path === "/products") {
    if (pendingCreateHold) {
      const hold = pendingCreateHold;
      pendingCreateHold = null;
      await hold.promise;
    }

    return createProduct(config.body);
  }

  const productMatch = /^\/products\/([^/]+)$/.exec(config.path);
  if (productMatch) {
    const uuid = productMatch[1] ?? "";

    if (config.method === "GET") {
      if (detailHold) {
        const hold = detailHold;
        detailHold = null;
        await hold.promise;
      }

      return json(200, { data: findProduct(uuid) });
    }

    if (config.method === "PATCH") {
      if (patchHold) {
        const hold = patchHold;
        patchHold = null;
        await hold.promise;
      }

      if (patchFailure) {
        const failure = patchFailure;
        patchFailure = null;
        throw new HttpError(failure.message, {
          status: failure.status,
          messages: [failure.message],
          kind: failure.kind,
        });
      }

      const response = updateProduct(uuid, config.body);
      if (patchResponseOverride) {
        const override = patchResponseOverride;
        patchResponseOverride = null;
        catalog.products = catalog.products.map((product) =>
          product.uuid === uuid ? override : product,
        );
        return json(200, { data: override });
      }

      return response;
    }

    if (config.method === "DELETE") {
      findProduct(uuid);
      catalog.products = catalog.products.filter((product) => product.uuid !== uuid);
      return json(204, "");
    }
  }

  const simulateMatch = /^\/products\/([^/]+)\/simulate$/.exec(config.path);
  if (simulateMatch && config.method === "POST") {
    const product = findProduct(simulateMatch[1] ?? "");
    const parsed = simulateProductSchema.safeParse(config.body);
    if (!parsed.success) {
      fail(
        400,
        parsed.error.issues.map((issue) => issue.message),
      );
    }

    return json(200, {
      data: {
        uuid: product.uuid,
        ...calculateCostSimulation({
          cost: product.cost,
          salePrice: product.sale_price,
          targetMargin: parsed.data.target_margin ?? product.target_margin,
          inflationPercentage: parsed.data.inflation_percentage,
        }),
      },
    });
  }

  fail(404, ["El recurso no existe"]);
}

export function installMockApi(options?: {
  products?: readonly Product[];
  categories?: readonly Category[];
}): void {
  catalog = createCatalog(options?.products, options?.categories);
  setHttpTransport(mockTransport);
}

export function installNetworkFailure(): void {
  setHttpTransport(async () => {
    throw new HttpError("No se pudo conectar con el servidor.", {
      status: null,
      messages: ["No se pudo conectar con el servidor."],
      kind: "network",
    });
  });
}

export function installCreateFailure(status: number, message: string): void {
  const previous = mockTransport;
  setHttpTransport(async (config) => {
    if (config.method === "POST" && config.path === "/products") {
      throw new HttpError(message, {
        status,
        messages: [message],
        kind: "http",
      });
    }

    return previous(config);
  });
}

function createHold(): {
  hold: PatchHold;
  release: () => void;
} {
  let resolveHold: () => void = () => undefined;
  let rejectHold: (error: unknown) => void = () => undefined;
  const promise = new Promise<void>((resolve, reject) => {
    resolveHold = resolve;
    rejectHold = reject;
  });

  return {
    hold: {
      promise,
      resolve: resolveHold,
      reject: rejectHold,
    },
    release: () => {
      resolveHold();
    },
  };
}

export function holdNextCreate(): { release: () => void } {
  const created = createHold();
  pendingCreateHold = created.hold;
  return { release: created.release };
}

export function holdNextProductDetail(): { release: () => void } {
  const created = createHold();
  detailHold = created.hold;
  return { release: created.release };
}

export function holdNextDashboard(): { release: () => void } {
  const created = createHold();
  dashboardHold = created.hold;
  return { release: created.release };
}

export function holdNextPatch(): {
  release: () => void;
  fail: (status: number | null, message: string, kind?: "http" | "network") => void;
} {
  let resolveHold: () => void = () => undefined;
  let rejectHold: (error: unknown) => void = () => undefined;
  const promise = new Promise<void>((resolve, reject) => {
    resolveHold = resolve;
    rejectHold = reject;
  });

  patchHold = {
    promise,
    resolve: resolveHold,
    reject: rejectHold,
  };

  return {
    release: () => {
      resolveHold();
    },
    fail: (status, message, kind = status === null ? "network" : "http") => {
      patchFailure = { status, message, kind };
      resolveHold();
    },
  };
}

export function overrideNextPatchResponse(product: Product): void {
  patchResponseOverride = product;
}

function takeListHold(search: string | undefined): ListHold | undefined {
  const index = listHolds.findIndex(
    (hold) => hold.search === undefined || hold.search === search,
  );

  if (index === -1) {
    return undefined;
  }

  const [hold] = listHolds.splice(index, 1);
  return hold;
}

function waitForListHold(
  hold: ListHold,
  signal: AbortSignal | undefined,
  search: string,
): Promise<void> {
  if (hold.ignoreAbort || !signal) {
    return hold.promise;
  }

  if (signal.aborted) {
    abortedListSearches.push(search);
    throw new DOMException("The operation was aborted.", "AbortError");
  }

  return new Promise<void>((resolve, reject) => {
    const onAbort = () => {
      abortedListSearches.push(search);
      reject(new DOMException("The operation was aborted.", "AbortError"));
    };

    signal.addEventListener("abort", onAbort, { once: true });
    hold.promise.then(
      () => {
        signal.removeEventListener("abort", onAbort);
        resolve();
      },
      (error: unknown) => {
        signal.removeEventListener("abort", onAbort);
        reject(error);
      },
    );
  });
}

export function holdNextProductList(options?: {
  search?: string;
  ignoreAbort?: boolean;
}): {
  started: () => boolean;
  release: () => void;
  fail: (
    status: number | null,
    message: string,
    kind?: "http" | "network",
  ) => void;
} {
  let resolveHold: () => void = () => undefined;
  let rejectHold: (error: unknown) => void = () => undefined;
  const promise = new Promise<void>((resolve, reject) => {
    resolveHold = resolve;
    rejectHold = reject;
  });

  const hold: ListHold = {
    search: options?.search,
    ignoreAbort: options?.ignoreAbort === true,
    started: false,
    promise,
    resolve: resolveHold,
    reject: rejectHold,
    failure: null,
  };

  listHolds.push(hold);

  return {
    started: () => hold.started,
    release: () => {
      resolveHold();
    },
    fail: (status, message, kind = status === null ? "network" : "http") => {
      hold.failure = { status, message, kind };
      resolveHold();
    },
  };
}

export function getStartedProductListSearches(): string[] {
  return [...startedListSearches];
}

export function getAbortedProductListSearches(): string[] {
  return [...abortedListSearches];
}

export function resetMockApi(): void {
  catalog = createCatalog();
  patchHold = null;
  pendingCreateHold = null;
  detailHold = null;
  dashboardHold = null;
  patchFailure = null;
  patchResponseOverride = null;
  listHolds.splice(0, listHolds.length);
  startedListSearches.splice(0, startedListSearches.length);
  abortedListSearches.splice(0, abortedListSearches.length);
  resetHttpTransport();
}
