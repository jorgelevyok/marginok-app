import { categoryListResponseSchema } from "@marginok/shared";
import { requestJson } from "./http-client";

export async function listCategories(signal?: AbortSignal) {
  const response = await requestJson(
    { method: "GET", path: "/categories", signal },
    categoryListResponseSchema,
  );
  return response.data;
}
