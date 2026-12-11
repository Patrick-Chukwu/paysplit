"use client";

import { ChevronRightIcon, SplitIcon } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Pagination } from "@/components/ui/pagination";
import { QueryState } from "@/components/ui/query-state";
import { Skeleton } from "@/components/ui/skeleton";
import { formatKobo } from "@/lib/money";
import { cn } from "@/lib/utils";
import { useSplitRules } from "../hooks";
import type { SplitRule } from "../schemas";
import { MethodBadge, PausedBadge } from "./method-badge";
import { NewRuleLink } from "./new-rule-link";

const PAGE_SIZE = 10;
const FILTERS = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "paused", label: "Paused" },
] as const;

type StatusFilter = (typeof FILTERS)[number]["value"];

function readFilters(params: URLSearchParams): { status: StatusFilter; page: number } {
  const status = FILTERS.find((filter) => filter.value === params.get("status"))?.value ?? "all";
  const page = Math.max(1, Number.parseInt(params.get("page") ?? "1", 10) || 1);
  return { status, page };
}

function RuleRow({ rule }: { rule: SplitRule }) {
  return (
    <li>
      <Link
        href={`/split-rules/${rule.id}`}
        className={cn(
          "flex min-h-16 items-center gap-4 rounded-xl border border-border bg-card px-4 py-3 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring",
          rule.status === "paused" && "bg-muted/60",
        )}
      >
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className="truncate font-medium text-foreground">{rule.name}</span>
            {rule.status === "paused" ? <PausedBadge /> : null}
          </span>
          <span className="truncate text-sm text-muted-foreground">
            {rule.destination.name} · {rule.destinationType === "wallet" ? "Wallet" : "Beneficiary"} · Priority {rule.priority}
          </span>
        </span>
        <span className="flex flex-col items-end gap-1">
          <MethodBadge method={rule.method} />
          <span className="text-sm text-foreground tabular-nums">
            {rule.displayValue}
            {rule.method === "percentage" ? <span className="text-muted-foreground"> · {formatKobo(rule.plannedAmount)}</span> : null}
          </span>
        </span>
        <ChevronRightIcon aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
      </Link>
    </li>
  );
}

/** The salary rules in priority order, filtered by status, with the filter and page kept in the URL. */
export function RuleList() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { status, page } = readFilters(new URLSearchParams(searchParams));
  const rules = useSplitRules({ status, page, limit: PAGE_SIZE });

  function hrefFor(next: { status?: StatusFilter; page?: number }) {
    const params = new URLSearchParams(searchParams);
    const nextStatus = next.status ?? status;
    const nextPage = next.page ?? 1;
    if (nextStatus === "all") params.delete("status");
    else params.set("status", nextStatus);
    if (nextPage === 1) params.delete("page");
    else params.set("page", String(nextPage));
    const query = params.toString();
    return query ? `${pathname}?${query}` : pathname;
  }

  return (
    <section aria-labelledby="salary-rules-title" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="salary-rules-title" className="text-lg text-foreground">
          Salary rules
        </h2>
        <nav aria-label="Filter rules by status">
          <ul className="flex gap-1 rounded-xl bg-muted p-1">
            {FILTERS.map((filter) => (
              <li key={filter.value}>
                <Link
                  href={hrefFor({ status: filter.value })}
                  replace
                  scroll={false}
                  aria-current={filter.value === status ? "page" : undefined}
                  className={cn(
                    "flex min-h-9 items-center rounded-lg px-4 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring",
                    filter.value === status ? "bg-card font-semibold text-foreground shadow-xs" : "text-gray-800 hover:text-foreground",
                  )}
                >
                  {filter.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <QueryState
        query={rules}
        loading={
          <ul className="flex flex-col gap-3">
            {[0, 1, 2].map((row) => (
              <li key={row}>
                <Skeleton className="h-16 rounded-xl" />
              </li>
            ))}
          </ul>
        }
        isEmpty={(data) => data.pagination.total === 0}
        empty={
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border bg-card p-10 text-center">
            <SplitIcon aria-hidden="true" className="size-8 text-muted-foreground" />
            <h3 className="text-lg font-medium text-foreground">
              {status === "all" ? "No split rules yet" : status === "active" ? "No active rules" : "No paused rules"}
            </h3>
            <p className="max-w-sm text-sm text-muted-foreground">
              {status === "all"
                ? "A rule moves part of each salary into a wallet or to a beneficiary, in priority order."
                : "Rules with this status will appear here."}
            </p>
            {status === "all" ? <NewRuleLink align="start" /> : null}
          </div>
        }
        errorMessage="We could not load your split rules."
      >
        {(data) => (
          <div className="flex flex-col gap-4">
            <ul className="flex flex-col gap-3">
              {data.data.map((rule) => (
                <RuleRow key={rule.id} rule={rule} />
              ))}
            </ul>
            {data.pagination.pages > 1 ? (
              <Pagination
                page={data.pagination.page}
                pages={data.pagination.pages}
                total={data.pagination.total}
                limit={data.pagination.limit}
                noun="rules"
                onPageChange={(next) => router.replace(hrefFor({ page: next }), { scroll: false })}
              />
            ) : null}
          </div>
        )}
      </QueryState>
    </section>
  );
}
