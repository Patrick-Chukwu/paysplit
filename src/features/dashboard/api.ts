import { apiClient } from "@/lib/api/client";
import { cashFlowSchema, dashboardSummarySchema } from "./schemas";

export function getDashboardSummary(signal?: AbortSignal) {
  return apiClient.request("/dashboard/summary", { schema: dashboardSummarySchema, signal });
}

/** Cash flow between two Lagos dates (YYYY-MM-DD), inclusive. */
export function getCashFlow(range: { from: string; to: string }, signal?: AbortSignal) {
  return apiClient.request("/dashboard/cash-flow", { query: range, schema: cashFlowSchema, signal });
}
