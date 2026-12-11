import { apiClient } from "@/lib/api/client";
import type { SplitRulePayload } from "./form";
import { createSplitRuleResponseSchema, splitRuleListSchema, splitRuleSchema, splitRulesSummarySchema } from "./schemas";

export type SplitRuleListQuery = { page?: number; limit?: number; status?: "all" | "active" | "paused" };

export function getSplitRulesSummary(signal?: AbortSignal) {
  return apiClient.request("/split-rules/summary", { schema: splitRulesSummarySchema, signal });
}

export function getSplitRules(query: SplitRuleListQuery, signal?: AbortSignal) {
  return apiClient.request("/split-rules", { query, schema: splitRuleListSchema, signal });
}

export function getSplitRule(id: string, signal?: AbortSignal) {
  return apiClient.request(`/split-rules/${encodeURIComponent(id)}`, { schema: splitRuleSchema, signal });
}

export function createSplitRule(payload: SplitRulePayload) {
  return apiClient.request("/split-rules", { method: "POST", body: payload, schema: createSplitRuleResponseSchema });
}

/*
 * The PATCH and DELETE success bodies have not been sampled; callers refetch
 * the rules instead of reading them.
 */

export function updateSplitRule(id: string, payload: Partial<SplitRulePayload>) {
  return apiClient.request<unknown>(`/split-rules/${encodeURIComponent(id)}`, { method: "PATCH", body: payload });
}

export function deleteSplitRule(id: string) {
  return apiClient.request<unknown>(`/split-rules/${encodeURIComponent(id)}`, { method: "DELETE" });
}
