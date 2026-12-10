"use client";

import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import { getBanks, getBeneficiaries, resolveAccount } from "./api";
import { ACCOUNT_NUMBER_PATTERN } from "./schemas";

export function useBanks() {
  // The API caches the bank list for 24 hours, so the browser does not need to refetch it.
  return useQuery({ queryKey: queryKeys.banks.all, queryFn: ({ signal }) => getBanks(signal), staleTime: Infinity });
}

const FIRST_PAGE = { page: 1, limit: 10 };

export function useBeneficiaryCount() {
  return useQuery({
    queryKey: queryKeys.beneficiaries.list(FIRST_PAGE),
    queryFn: ({ signal }) => getBeneficiaries(FIRST_PAGE, signal),
    select: (data) => data.pagination.total,
  });
}

/**
 * Looks up the account name once a bank is chosen and all 10 digits are in.
 * The API caches lookups for 30 minutes, and so does this query, so
 * re-entering the same number does not call the bank again. A failed lookup
 * is not retried: the number is probably wrong.
 */
export function useResolvedAccount(bankCode: string, accountNumber: string) {
  const ready = bankCode !== "" && ACCOUNT_NUMBER_PATTERN.test(accountNumber);
  return useQuery({
    queryKey: queryKeys.beneficiaries.resolve(bankCode, accountNumber),
    queryFn: ({ signal }) => resolveAccount(bankCode, accountNumber, signal),
    enabled: ready,
    staleTime: 30 * 60 * 1000,
    retry: false,
  });
}
