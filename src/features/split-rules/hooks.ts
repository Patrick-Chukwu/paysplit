"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { queryKeys } from "@/lib/query-keys";
import { getSplitRule, getSplitRules, getSplitRulesSummary, type SplitRuleListQuery } from "./api";

export function useSplitRulesSummary() {
  return useQuery({ queryKey: queryKeys.splitRules.summary(), queryFn: ({ signal }) => getSplitRulesSummary(signal) });
}

export function useSplitRules(query: SplitRuleListQuery) {
  return useQuery({
    queryKey: queryKeys.splitRules.list(query),
    queryFn: ({ signal }) => getSplitRules(query, signal),
    placeholderData: (previous) => previous,
  });
}

/** Every rule, for the form's one-rule-per-destination and over-allocation checks. The API caps a page at 100. */
const ALL_RULES = { page: 1, limit: 100, status: "all" } as const;

export function useAllSplitRules() {
  return useQuery({ queryKey: queryKeys.splitRules.list(ALL_RULES), queryFn: ({ signal }) => getSplitRules(ALL_RULES, signal) });
}

export function useSplitRule(id: string) {
  return useQuery({ queryKey: queryKeys.splitRules.detail(id), queryFn: ({ signal }) => getSplitRule(id, signal) });
}

/**
 * Refetches everything a rule change affects: the rules and their summary,
 * the dashboard's allocation figures, the wallets' linked rules, and the
 * setup checklist's "has a split rule" step.
 */
export function useRefreshAfterRuleChange() {
  const queryClient = useQueryClient();
  return useCallback(
    () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.splitRules.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.wallets.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.setup.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.auth.me() }),
      ]),
    [queryClient],
  );
}
