import { z } from "zod";
import { categorySchema } from "@/features/categories/schemas";
import { apiClient } from "@/lib/api/client";
import { toFilterQuery, toListQuery, type TransactionFilters } from "./filters";

/**
 * One transaction from GET /transactions, sampled on 2026-12-13 from a
 * simulated salary credit. Amounts are kobo; `signedAmount` is negative for
 * money leaving the salary account. `category` was null on that credit; for
 * splits it is read as the shared category shape, and anything else falls
 * back to null rather than failing the whole list.
 */
export const transactionSchema = z.object({
  id: z.string(),
  reference: z.string(),
  type: z.string(),
  status: z.string(),
  title: z.string(),
  direction: z.string(),
  amount: z.number(),
  signedAmount: z.number(),
  currency: z.string(),
  category: categorySchema.nullable().catch(null),
  destination: z.object({ type: z.string(), id: z.string().nullable(), name: z.string() }),
  narration: z.string().nullable(),
  createdAt: z.string(),
});

export type Transaction = z.infer<typeof transactionSchema>;

/** GET /transactions: a page of transactions and the paging envelope. */
export const transactionListSchema = z.object({
  data: z.array(transactionSchema),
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
