import { z } from "zod";
import { apiClient } from "@/lib/api/client";
import { toFilterQuery, toListQuery, type TransactionFilters } from "./filters";

/**
 * GET /transactions. The paging envelope was sampled from the sandbox; no
 * transaction has been seen yet, because the test account cannot receive
 * money before KYC, so items stay unknown.
 */
export const transactionListSchema = z.object({
  data: z.array(z.unknown()),
  pagination: z.object({ total: z.number(), page: z.number(), limit: z.number(), pages: z.number() }),
});

export function getTransactions(filters: TransactionFilters, signal?: AbortSignal) {
  return apiClient.request("/transactions", { query: toListQuery(filters), schema: transactionListSchema, signal });
}

/**
 * Downloads the statement CSV for the given filters and date range. The API
 * names the file, for example "paysplit-statement-20261210.csv".
 */
export function downloadStatementCsv(filters: TransactionFilters) {
  return apiClient.download("/transactions/export", { query: toFilterQuery(filters) });
}
