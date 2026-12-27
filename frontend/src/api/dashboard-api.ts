import { dashboardSummaryResponseSchema } from "@marginok/shared";
import { requestJson } from "./http-client";

export async function getDashboardSummary(signal?: AbortSignal) {
  const response = await requestJson(
    { method: "GET", path: "/dashboard/summary", signal },
    dashboardSummaryResponseSchema,
  );
  return response.data;
}
