"use client";

import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import { getSplitRulesSummary } from "./api";

export function useSplitRulesSummary() {
  return useQuery({ queryKey: queryKeys.splitRules.summary(), queryFn: ({ signal }) => getSplitRulesSummary(signal) });
}
