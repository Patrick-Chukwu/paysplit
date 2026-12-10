import { apiClient } from "@/lib/api/client";
import { splitRulesSummarySchema } from "./schemas";

export function getSplitRulesSummary(signal?: AbortSignal) {
  return apiClient.request("/split-rules/summary", { schema: splitRulesSummarySchema, signal });
}
