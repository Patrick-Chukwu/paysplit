"use client";

import { ReceiptTextIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import { QueryState } from "@/components/ui/query-state";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { DEFAULT_FILTERS, hasActiveFilters } from "../filters";
import { useTransactionFilters, useTransactions } from "../hooks";
import { StatementDialog } from "./statement-dialog";
import { TransactionFiltersBar } from "./transaction-filters";

/**
 * The transactions page: filters in the URL, results and paging. Rows are
 * not drawn yet: no transaction has been sampled from the API, so the page
 * reports how many match and pages through them.
 */
export function TransactionsView() {
  const { filters, setFilters } = useTransactionFilters();
  const transactions = useTransactions(filters);
  const filtered = hasActiveFilters(filters);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Transactions"
        breadcrumbs={[{ label: "Dashboard", href: "/dashboard" }, { label: "Transactions" }]}
        actions={<StatementDialog filters={filters} />}
      />
      <section aria-labelledby="transactions-title" className="flex flex-col gap-6 rounded-3xl border border-border bg-card p-4 sm:p-6">
        <h2 id="transactions-title" className="sr-only">
          Transaction history
        </h2>
        <TransactionFiltersBar filters={filters} onChange={setFilters} />
        <QueryState
          query={transactions}
          loading={
            <div className="flex flex-col gap-2">
              {Array.from({ length: 5 }, (_, index) => (
                <Skeleton key={index} className="h-14 w-full rounded-xl" />
              ))}
            </div>
          }
          isEmpty={(data) => data.pagination.total === 0}
          empty={
            <div className="flex flex-col items-center gap-3 py-12 text-center">
              <ReceiptTextIcon aria-hidden="true" className="size-8 text-muted-foreground" />
              <h3 className="text-lg font-medium text-foreground">{filtered ? "No transactions match these filters" : "No transactions yet"}</h3>
              <p className="max-w-sm text-sm text-muted-foreground">
                {filtered ? "Try a wider date range or fewer filters." : "Salary credits and splits will appear here as they happen."}
              </p>
              {filtered ? (
                <Button variant="outline" onClick={() => setFilters({ ...DEFAULT_FILTERS, limit: filters.limit })}>
                  Clear filters
                </Button>
              ) : null}
            </div>
          }
          errorMessage="We could not load your transactions."
        >
          {(data) => (
            // The previous page stays visible, dimmed and marked busy, while the next one loads.
            <div aria-busy={transactions.isPlaceholderData} className={cn("flex flex-col gap-4 transition-opacity", transactions.isPlaceholderData && "opacity-60")}>
              <p className="text-sm text-foreground">
                {data.pagination.total} {data.pagination.total === 1 ? "transaction matches" : "transactions match"}.
              </p>
              <Pagination
                page={data.pagination.page}
                pages={data.pagination.pages}
                total={data.pagination.total}
                limit={data.pagination.limit}
                onPageChange={(page) => setFilters({ page })}
                noun="transactions"
              />
            </div>
          )}
        </QueryState>
      </section>
    </div>
  );
}
