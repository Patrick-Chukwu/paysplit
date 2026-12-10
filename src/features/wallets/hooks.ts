"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { queryKeys } from "@/lib/query-keys";
import { getAccentColors, getWallet, getWallets } from "./api";

export function useWallets() {
  return useQuery({ queryKey: queryKeys.wallets.list(), queryFn: ({ signal }) => getWallets(signal) });
}

export function useWallet(id: string) {
  return useQuery({ queryKey: queryKeys.wallets.detail(id), queryFn: ({ signal }) => getWallet(id, signal) });
}

export function useAccentColors() {
  return useQuery({ queryKey: queryKeys.wallets.accentColors(), queryFn: ({ signal }) => getAccentColors(signal), staleTime: Infinity });
}

/**
 * Refetches everything a wallet change affects: the wallet queries, the
 * dashboard totals, the salary account balance after a move, and the setup
 * checklist's "has a wallet" step.
 */
export function useRefreshAfterWalletChange() {
  const queryClient = useQueryClient();
  return useCallback(
    () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.wallets.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.salaryAccount.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.setup.all }),
      ]),
    [queryClient],
  );
}
