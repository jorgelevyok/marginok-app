import { useQuery } from "@tanstack/react-query";
import { listCategories } from "../../api/categories-api";
import { queryKeys } from "../../app/query-client";

export function useCategoriesQuery() {
  return useQuery({
    queryKey: queryKeys.categories,
    queryFn: ({ signal }) => listCategories(signal),
  });
}
