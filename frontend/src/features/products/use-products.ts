import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type {
  CreateProduct,
  ProductListQuery,
  SimulateProduct,
  UpdateProduct,
} from "@marginok/shared";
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
    queryKey: [...queryKeys.products, "all"],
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
    mutationFn: ({ uuid, input }: { uuid: string; input: UpdateProduct }) =>
      updateProduct(uuid, input),
    onSuccess: async () => {
      await invalidateCatalog(queryClient);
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
