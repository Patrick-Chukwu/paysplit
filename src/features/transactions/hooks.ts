"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo } from "react";
import { queryKeys } from "@/lib/query-keys";
import { getTransactions } from "./api";
import { parseFilters, serializeFilters, updateFilters, type TransactionFilters } from "./filters";

/** The filters in the URL, and a setter that writes changes back to it. */
export function useTransactionFilters() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const filters = useMemo(() => parseFilters(new URLSearchParams(searchParams)), [searchParams]);

  const setFilters = useCallback(
    (change: Partial<TransactionFilters>) => {
      const query = serializeFilters(updateFilters(filters, change));
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [filters, pathname, router],
  );

  return { filters, setFilters };
}

/** One page of transactions. The previous page stays on screen while the next loads. */
export function useTransactions(filters: TransactionFilters) {
  return useQuery({
    queryKey: queryKeys.transactions.list({ ...filters }),
    queryFn: ({ signal }) => getTransactions(filters, signal),
    placeholderData: keepPreviousData,
  });
}
