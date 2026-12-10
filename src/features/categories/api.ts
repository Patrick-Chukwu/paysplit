import { apiClient } from "@/lib/api/client";
import { categoryListSchema } from "./schemas";

export function getCategories(signal?: AbortSignal) {
  return apiClient.request("/categories", { schema: categoryListSchema, signal });
}
