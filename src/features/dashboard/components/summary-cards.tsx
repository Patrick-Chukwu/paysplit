"use client";

import { ArrowUpIcon } from "lucide-react";
import { QueryState } from "@/components/ui/query-state";
import { Skeleton } from "@/components/ui/skeleton";
import { StatCard, StatValue } from "@/components/ui/stat-card";
import { useSplitRulesSummary } from "@/features/split-rules/hooks";
import { formatCalendarDate, formatDate } from "@/lib/dates";
import { formatKobo } from "@/lib/money";
import { useDashboardSummary } from "../hooks";

const cardSkeleton = (
  <div className="flex flex-col gap-3">
    <Skeleton className="h-9 w-40" />
    <Skeleton className="h-4 w-48" />
  </div>
);

function plural(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`;
}

export function SplitAllocationCard() {
  const summary = useSplitRulesSummary();
  return (
    <StatCard title="Split Allocation" href="/split-rules">
      <QueryState query={summary} loading={cardSkeleton} errorMessage="We could not load your split allocation.">
        {(data) => (
          <div className="flex flex-col gap-2">
            <StatValue>{formatKobo(data.totalAllocated)}</StatValue>
            <p className="flex flex-wrap items-center justify-between gap-2 text-sm text-foreground">
              <span className="text-muted-foreground">{data.activeRules === 0 ? "No active rules" : plural(data.activeRules, "rule running", "rules running")}</span>
              {data.baselineSalary ? (
                <span className="flex items-center gap-1">
                  <ArrowUpIcon aria-hidden="true" className="size-4 text-success" />
                  {data.allocatedPercent}% of salary
                </span>
              ) : null}
            </p>
            {data.overAllocated ? (
              <p className="text-sm font-medium text-foreground">Your rules add up to more than your salary.</p>
            ) : null}
          </div>
        )}
      </QueryState>
    </StatCard>
  );
}

export function WalletsTotalCard() {
  const summary = useDashboardSummary();
  return (
    <StatCard title="Total in Wallets" href="/destinations">
      <QueryState query={summary} loading={cardSkeleton} errorMessage="We could not load your wallet total.">
        {(data) => (
          <div className="flex flex-col gap-2">
            <StatValue>{formatKobo(data.wallets.total)}</StatValue>
            <p className="flex flex-wrap justify-between gap-2 text-sm text-foreground">
              <span className="text-muted-foreground">{data.wallets.activeCount === 0 ? "No wallet created" : plural(data.wallets.activeCount, "active wallet", "active wallets")}</span>
              {data.wallets.withTargetCount > 0 ? <span>{plural(data.wallets.withTargetCount, "with a target", "with targets")}</span> : null}
            </p>
          </div>
        )}
      </QueryState>
    </StatCard>
  );
}

function fundStatusLabel(status: string): string {
  return status === "unavailable" ? "Unavailable" : status.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());
}

/**
 * The next split and salary dates. Both are forecasts, so both are labelled
 * "Expected", never "Confirmed".
 */
export function NextSplitRunCard() {
  const summary = useDashboardSummary();
  return (
    <StatCard title="Expected Next Split Run" href="/split-rules">
      <QueryState query={summary} loading={cardSkeleton} errorMessage="We could not load your next split date.">
        {(data) => (
          <div className="flex flex-col gap-2">
            <StatValue>{data.nextSplitRun.date ? formatDate(data.nextSplitRun.date) : "Not scheduled"}</StatValue>
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
              <dt className="text-muted-foreground">Expected salary</dt>
              <dd className="text-right text-foreground">{data.income ? formatCalendarDate(data.income.nextPayday) : "Not set"}</dd>
              <dt className="text-muted-foreground">Fund Status:</dt>
              <dd className="text-right">
                <span className="rounded-full bg-red-500/10 px-2 py-0.5 text-xs font-medium text-destructive">
                  {fundStatusLabel(data.nextSplitRun.fundStatus)}
                </span>
              </dd>
            </dl>
          </div>
        )}
      </QueryState>
    </StatCard>
  );
}
