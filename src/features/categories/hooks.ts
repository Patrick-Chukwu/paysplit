"use client";

import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import { getCategories } from "./api";

export function useCategories() {
  // Categories are fixed reference data, so one fetch per session is enough.
  return useQuery({ queryKey: queryKeys.categories.all, queryFn: ({ signal }) => getCategories(signal), staleTime: Infinity });
}
