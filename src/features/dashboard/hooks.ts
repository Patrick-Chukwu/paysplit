"use client";

import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import { getCashFlow, getDashboardSummary } from "./api";

export function useDashboardSummary() {
  return useQuery({ queryKey: queryKeys.dashboard.summary(), queryFn: ({ signal }) => getDashboardSummary(signal) });
}

export function useCashFlow(range: { from: string; to: string }) {
  return useQuery({
    queryKey: queryKeys.dashboard.cashFlow(range),
    queryFn: ({ signal }) => getCashFlow(range, signal),
    // Keep the previous range's chart on screen while a new range loads.
    placeholderData: (previous) => previous,
  });
}
