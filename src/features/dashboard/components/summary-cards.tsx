"use client";

import { ArrowUpIcon } from "lucide-react";
import { QueryState } from "@/components/ui/query-state";
import { Skeleton } from "@/components/ui/skeleton";
import { StatCard, StatValue } from "@/components/ui/stat-card";
import { useSplitRulesSummary } from "@/features/split-rules/hooks";
import { formatCalendarDate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { Amount } from "../balance-mask";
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
            <StatValue>
              <Amount kobo={data.totalAllocated} />
            </StatValue>
            <p className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="text-gray-700">{data.activeRules === 0 ? "No set rule" : `${data.activeRules} Split running`}</span>
              <span className="flex items-center gap-1 text-green-700">
                <ArrowUpIcon aria-hidden="true" className="size-4" />
                {data.baselineSalary ? (
                  `${data.allocatedPercent}% of Salary`
                ) : (
                  <>
                    <span aria-hidden="true">-</span>
                    <span className="sr-only">No salary set</span>
                  </>
                )}
              </span>
            </p>
            {data.overAllocated ? <p className="text-sm font-medium text-foreground">Your rules add up to more than your salary.</p> : null}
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
            <StatValue>
              <Amount kobo={data.wallets.total} />
            </StatValue>
            <p className="flex flex-wrap justify-between gap-2 text-sm">
              <span className="text-gray-700">{plural(data.wallets.activeCount, "Active wallet", "Active wallets")}</span>
              <span className="text-foreground">
                {data.wallets.activeCount === 0 ? "No wallet created" : plural(data.wallets.withTargetCount, "Target wallet", "Target wallets")}
              </span>
            </p>
          </div>
        )}
      </QueryState>
    </StatCard>
  );
}

/** The API's fund status as a label, such as "unavailable" as "Unavailable". */
function fundStatusLabel(status: string): string {
  return status.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());
}

/** The next split date, a forecast, so the card's title calls it expected. */
export function NextSplitRunCard() {
  const summary = useDashboardSummary();
  return (
    <StatCard title="Expected Next Split Run" href="/split-rules">
      <QueryState query={summary} loading={cardSkeleton} errorMessage="We could not load your next split date.">
        {(data) => (
          <div className="flex flex-col gap-2">
            <StatValue>
              {data.nextSplitRun.date ? (
                formatCalendarDate(data.nextSplitRun.date)
              ) : (
                <>
                  <span aria-hidden="true">-</span>
                  <span className="sr-only">Not scheduled</span>
                </>
              )}
            </StatValue>
            <p className="flex items-center justify-between gap-2 text-sm">
              <span className="text-gray-700">Fund Status:</span>
              {/* Red is only a hint; the API's own word for the status is always shown. */}
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-xs font-medium",
                  data.nextSplitRun.fundStatus === "unavailable" ? "bg-red-500/10 text-destructive" : "bg-gray-100 text-foreground",
                )}
              >
                {fundStatusLabel(data.nextSplitRun.fundStatus)}
              </span>
            </p>
          </div>
        )}
      </QueryState>
    </StatCard>
  );
}
