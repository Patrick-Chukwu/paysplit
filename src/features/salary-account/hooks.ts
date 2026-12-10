"use client";

import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import { getSalaryAccount } from "./api";

export function useSalaryAccount() {
  return useQuery({ queryKey: queryKeys.salaryAccount.detail(), queryFn: ({ signal }) => getSalaryAccount(signal) });
}
