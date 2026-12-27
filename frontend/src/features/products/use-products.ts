import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  updateProductSchema,
  type CreateProduct,
  type ProductListQuery,
  type SimulateProduct,
  type UpdateProduct,
} from "@marginok/shared";
import type { Category } from "../../api/contracts";
import {
  createProduct,
  deleteProduct,
  getProduct,
  listAllProducts,
  listProducts,
  simulateProduct,
  updateProduct,
} from "../../api/products-api";
import { queryKeys } from "../../app/query-client";
import {
  buildOptimisticProduct,
  findCachedProduct,
  restoreProductCaches,
  snapshotProductCaches,
  writeProductToCaches,
  type ProductCacheSnapshot,
} from "./optimistic-product-cache";
import {
  tryLockProductUpdate,
  unlockProductUpdate,
} from "./product-update-lock";
import { setProductUpdatePhase } from "./product-update-status";

async function invalidateCatalog(queryClient: ReturnType<typeof useQueryClient>) {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: queryKeys.products }),
    queryClient.invalidateQueries({ queryKey: queryKeys.dashboard }),
  ]);
}

export function useProductsQuery(query: ProductListQuery) {
  return useQuery({
    queryKey: queryKeys.productList(query),
    queryFn: ({ signal }) => listProducts(query, signal),
    placeholderData: keepPreviousData,
  });
}

export function useAllProductsQuery() {
  return useQuery({
    queryKey: queryKeys.allProducts,
    queryFn: ({ signal }) => listAllProducts(signal),
  });
}

export function useProductQuery(uuid: string | undefined) {
  return useQuery({
    queryKey: queryKeys.product(uuid ?? ""),
    queryFn: ({ signal }) => getProduct(uuid ?? "", signal),
    enabled: Boolean(uuid),
  });
}

export function useCreateProduct() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateProduct) => createProduct(input),
    onSuccess: async () => {
      await invalidateCatalog(queryClient);
    },
  });
}

export function useUpdateProduct() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ uuid, input }: { uuid: string; input: UpdateProduct }) => {
      const parsed = updateProductSchema.parse(input);
      return updateProduct(uuid, parsed);
    },
    onMutate: async ({ uuid, input }) => {
      const parsed = updateProductSchema.parse(input);

      if (!tryLockProductUpdate(uuid)) {
        throw new Error(
          "Hay una actualización pendiente para este producto. Esperá a que termine.",
        );
      }

      await Promise.all([
        queryClient.cancelQueries({ queryKey: queryKeys.products }),
        queryClient.cancelQueries({ queryKey: queryKeys.dashboard }),
      ]);

      const snapshot = snapshotProductCaches(queryClient, uuid);
      const current = findCachedProduct(queryClient, uuid);
      const categories = queryClient.getQueryData<Category[]>(
        queryKeys.categories,
      );

      if (current) {
        const optimistic = buildOptimisticProduct(current, parsed, categories);
        snapshot.dashboardRebuilt = writeProductToCaches(
          queryClient,
          optimistic,
        );
      }

      setProductUpdatePhase(uuid, "pending");
      return { snapshot, locked: true as const };
    },
    onSuccess: (product) => {
      writeProductToCaches(queryClient, product);
      setProductUpdatePhase(product.uuid, "confirmed");
    },
    onError: (
      _error,
      variables,
      context: { snapshot: ProductCacheSnapshot; locked: true } | undefined,
    ) => {
      if (context?.snapshot) {
        restoreProductCaches(queryClient, context.snapshot);
        setProductUpdatePhase(variables.uuid, "restored");
        return;
      }

      setProductUpdatePhase(variables.uuid, "failed");
    },
    onSettled: async (_data, _error, variables, context) => {
      if (context?.locked) {
        unlockProductUpdate(variables.uuid);
        await invalidateCatalog(queryClient);
      }
    },
  });
}

export function useDeleteProduct() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (uuid: string) => deleteProduct(uuid),
    onSuccess: async () => {
      await invalidateCatalog(queryClient);
    },
  });
}

export function useSimulateProduct() {
  return useMutation({
    mutationFn: ({ uuid, input }: { uuid: string; input: SimulateProduct }) =>
      simulateProduct(uuid, input),
  });
}
