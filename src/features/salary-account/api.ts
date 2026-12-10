import { apiClient } from "@/lib/api/client";
import { salaryAccountSchema } from "./schemas";

export function getSalaryAccount(signal?: AbortSignal) {
  return apiClient.request("/salary-account", { schema: salaryAccountSchema, signal });
}
