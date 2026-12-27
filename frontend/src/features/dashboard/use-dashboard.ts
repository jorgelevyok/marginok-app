import { useQuery } from "@tanstack/react-query";
import { getDashboardSummary } from "../../api/dashboard-api";
import { queryKeys } from "../../app/query-client";

export function useDashboardQuery() {
  return useQuery({
    queryKey: queryKeys.dashboard,
    queryFn: ({ signal }) => getDashboardSummary(signal),
  });
}
