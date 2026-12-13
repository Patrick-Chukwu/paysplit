"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowDownLeftIcon, ChevronRightIcon, SearchIcon, UsersIcon, WalletIcon, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { QueryState } from "@/components/ui/query-state";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Skeleton } from "@/components/ui/skeleton";
import { getTransactions, type Transaction } from "@/features/transactions/api";
import { TransactionStatusBadge, toTransactionStatus } from "@/features/transactions/components/transaction-status-badge";
import { DEFAULT_FILTERS, type TransactionType } from "@/features/transactions/filters";
import { queryKeys } from "@/lib/query-keys";
import { formatDate } from "@/lib/dates";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import { Amount } from "../balance-mask";

const TABS = [
  { value: "all", label: "All Transactions" },
  { value: "wallet", label: "Wallets" },
  { value: "beneficiary", label: "Beneficiaries" },
] as const;

/** The spec says the dashboard shows five entries. */
const RECENT_LIMIT = 5;
const SEARCH_DELAY_MS = 300;
const DESTINATION_ICONS: Record<string, LucideIcon> = { wallet: WalletIcon, beneficiary: UsersIcon };

/**
 * There is no transaction page yet, so a row opens the full ledger searched
 * for its reference, which the API's search covers.
 */
function ledgerHref(transaction: Transaction): string {
  return `/transactions?${new URLSearchParams({ search: transaction.reference })}`;
}

function SignedAmount({ transaction }: { transaction: Transaction }) {
  const sign = transaction.signedAmount < 0 ? "-" : "+";
  return (
    <span className="font-medium text-blue-700 tabular-nums">
      <Amount kobo={Math.abs(transaction.signedAmount)} prefix={sign} />
    </span>
  );
}

function DestinationIcon({ transaction }: { transaction: Transaction }) {
  const Icon = DESTINATION_ICONS[transaction.destination.type] ?? ArrowDownLeftIcon;
  return (
    <span aria-hidden="true" className="flex size-7 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-600">
      <Icon className="size-4" />
    </span>
  );
}

function CategoryPill({ transaction }: { transaction: Transaction }) {
  return transaction.category ? (
    <span className="rounded-lg border border-border px-2.5 py-1 text-sm text-foreground">{transaction.category.name}</span>
  ) : (
    <span className="text-sm text-gray-700">
      <span aria-hidden="true">-</span>
      <span className="sr-only">No category</span>
    </span>
  );
}

const rowLinkClass = "flex size-8 items-center justify-center rounded-lg outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring";

/** The entries as a table on wide screens and as a list on phones, where five columns do not fit. */
function ActivityRows({ transactions }: { transactions: readonly Transaction[] }) {
  return (
    <>
      <table className="hidden w-full text-left text-sm md:table">
        <caption className="sr-only">Recent activity</caption>
        <thead>
          <tr className="border-b border-border text-xs text-gray-700">
            <th scope="col" className="px-5 py-3 font-normal">Destination / Rule</th>
            <th scope="col" className="px-3 py-3 font-normal">Category</th>
            <th scope="col" className="px-3 py-3 font-normal">Date</th>
            <th scope="col" className="px-3 py-3 font-normal">Status</th>
            <th scope="col" className="px-3 py-3 font-normal">Amount</th>
            <th scope="col" className="w-12 px-3 py-3">
              <span className="sr-only">Open</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {transactions.map((transaction) => (
            <tr key={transaction.id} className="border-b border-border last:border-b-0">
              <td className="px-5 py-3">
                <span className="flex items-center gap-3 text-foreground">
                  <DestinationIcon transaction={transaction} />
                  {transaction.title}
                </span>
              </td>
              <td className="px-3 py-3">
                <CategoryPill transaction={transaction} />
              </td>
              <td className="px-3 py-3 whitespace-nowrap text-foreground">{formatDate(transaction.createdAt)}</td>
              <td className="px-3 py-3">
                <TransactionStatusBadge status={toTransactionStatus(transaction.status)} />
              </td>
              <td className="px-3 py-3">
                <SignedAmount transaction={transaction} />
              </td>
              <td className="px-3 py-3">
                <Link href={ledgerHref(transaction)} aria-label={`View ${transaction.title} in the ledger`} className={rowLinkClass}>
                  <ChevronRightIcon aria-hidden="true" className="size-5" />
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <ul aria-label="Recent activity" className="flex flex-col md:hidden">
        {transactions.map((transaction) => (
          <li key={transaction.id} className="border-b border-border last:border-b-0">
            <Link
              href={ledgerHref(transaction)}
              className="flex items-center gap-3 px-4 py-3 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset"
            >
              <DestinationIcon transaction={transaction} />
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="truncate text-sm text-foreground">{transaction.title}</span>
                <span className="flex flex-wrap items-center gap-2 text-xs text-gray-700">
                  {formatDate(transaction.createdAt)}
                  <TransactionStatusBadge status={toTransactionStatus(transaction.status)} />
                </span>
              </span>
              <SignedAmount transaction={transaction} />
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

const linkClass = "flex items-center gap-1 rounded-sm text-sm text-primary outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring";

/**
 * "Recent Activity & Splits": the five latest entries from GET
 * /transactions, filtered by the tabs and a search that waits for typing to
 * pause.
 */
export function RecentActivityCard() {
  const [type, setType] = useState<TransactionType>("all");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search.trim(), SEARCH_DELAY_MS);
  const filters = { ...DEFAULT_FILTERS, type, search: debouncedSearch, limit: RECENT_LIMIT };
  const activity = useQuery({
    queryKey: queryKeys.transactions.list({ ...filters }),
    queryFn: ({ signal }) => getTransactions(filters, signal),
  });

  return (
    <section aria-labelledby="recent-activity-title" className="flex flex-col gap-3 rounded-2xl border border-border bg-off-white p-2">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 pt-2">
        <h2 id="recent-activity-title" className="text-lg text-foreground">
          Recent Activity &amp; Splits
        </h2>
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <label htmlFor="recent-activity-search" className="sr-only">
              Search activity
            </label>
            <SearchIcon aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-gray-700" />
            <Input
              id="recent-activity-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search"
              maxLength={100}
              className="h-10 w-36 rounded-xl pl-10 text-sm"
            />
          </div>
          <SegmentedControl
            legend="Activity type"
            hideLegend
            options={TABS}
            value={type}
            onValueChange={(value) => setType(value as TransactionType)}
          />
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card">
        <QueryState
          query={activity}
          loading={
            <div className="flex flex-col gap-2 p-4">
              {Array.from({ length: 3 }, (_, index) => (
                <Skeleton key={index} className="h-10 w-full" />
              ))}
            </div>
          }
          isEmpty={(data) => data.pagination.total === 0}
          empty={
            <div className="flex flex-col items-center gap-1 px-4 py-12 text-center">
              <p className="text-xl text-foreground">{debouncedSearch ? "No matching activity" : "No activity yet"}</p>
              <p className="text-base text-foreground">
                {debouncedSearch ? "Try another search or tab." : "Activities will be displayed here."}
              </p>
            </div>
          }
          errorMessage="We could not load your recent activity."
        >
          {(data) => <ActivityRows transactions={data.data} />}
        </QueryState>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 px-4 pb-2">
        <p className="text-sm text-gray-700">
          {activity.data && activity.data.pagination.total > 0
            ? `Showing ${Math.min(RECENT_LIMIT, activity.data.data.length)} of ${activity.data.pagination.total} activity entries`
            : null}
        </p>
        <Link href="/transactions" className={linkClass}>
          View Full Ledger
          <ChevronRightIcon aria-hidden="true" className="size-4" />
        </Link>
      </div>
    </section>
  );
}
