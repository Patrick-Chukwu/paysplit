"use client";

import Link from "next/link";
import { QueryState } from "@/components/ui/query-state";
import { Skeleton } from "@/components/ui/skeleton";
import { formatKobo } from "@/lib/money";
import { useSplitRulesSummary } from "../hooks";
import type { SplitRulesSummary } from "../schemas";

const linkClass = "rounded-sm text-primary underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring";

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-2 rounded-xl bg-card p-3">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-xl font-medium tracking-tight text-foreground tabular-nums">{value}</dd>
    </div>
  );
}

function Overview({ summary }: { summary: SplitRulesSummary }) {
  if (summary.baselineSalary === null) {
    return (
      <p className="text-sm text-foreground">
        Add your monthly salary to see how your rules divide it.{" "}
        <Link href="/settings/salary-account" className={linkClass}>
          Add salary details
        </Link>
      </p>
    );
  }
  return (
    <div className="flex flex-col gap-4">
      {/* The bar is a picture of the legend below, which carries every figure in text. */}
      <div aria-hidden="true" className="flex h-5 overflow-hidden rounded-md bg-muted">
        {summary.segments.map((segment) => (
          <span key={segment.ruleId} style={{ width: `${Math.min(segment.percent, 100)}%`, backgroundColor: segment.color ?? "var(--color-primary)" }} />
        ))}
      </div>
      {summary.segments.length > 0 ? (
        <ul aria-label="Allocation by rule" className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-foreground">
          {summary.segments.map((segment) => (
            <li key={segment.ruleId} className="flex items-center gap-2">
              <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: segment.color ?? "var(--color-primary)" }} />
              <span>
                {segment.name} to {segment.destinationName}: <span className="tabular-nums">{formatKobo(segment.amount)}</span> ({segment.percent}%)
              </span>
            </li>
          ))}
          <li className="flex items-center gap-2">
            <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full bg-muted ring-1 ring-border" />
            <span>
              Unallocated: <span className="tabular-nums">{formatKobo(summary.remainder)}</span> ({summary.remainderPercent}%)
            </span>
          </li>
        </ul>
      ) : null}
      {summary.overAllocated ? (
        <p role="alert" className="rounded-xl border border-destructive/40 bg-destructive/5 p-3 text-sm text-foreground">
          Your active rules add up to more than your monthly salary. Lower a rule or pause one.
        </p>
      ) : null}
      <dl className="grid grid-cols-2 gap-2 rounded-2xl bg-blue-50 p-2 sm:grid-cols-3">
        <Figure label="Monthly Salary Baseline" value={formatKobo(summary.baselineSalary)} />
        <Figure label="Total Allocated" value={formatKobo(summary.totalAllocated)} />
        <Figure label="Total Unallocated" value={formatKobo(summary.remainder)} />
      </dl>
    </div>
  );
}

/** The allocation progress card from the design: the bar, its legend, and the salary figures. */
export function AllocationOverview() {
  const summary = useSplitRulesSummary();
  return (
    <section aria-labelledby="allocation-title" className="flex flex-col gap-4 rounded-2xl bg-linear-to-b from-blue-50 to-blue-25 p-3 md:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="allocation-title" className="text-base text-foreground">
          Allocation Progress
        </h2>
        {summary.data && summary.data.baselineSalary !== null ? (
          <p className="text-sm text-foreground">{summary.data.allocatedPercent}% of Salary</p>
        ) : null}
      </div>
      <QueryState
        query={summary}
        loading={
          <div className="flex flex-col gap-4">
            <Skeleton className="h-5 w-full" />
            <Skeleton className="h-5 w-2/3" />
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              <Skeleton className="h-20" />
              <Skeleton className="h-20" />
              <Skeleton className="h-20" />
            </div>
          </div>
        }
        errorMessage="We could not load your allocation."
      >
        {(data) => <Overview summary={data} />}
      </QueryState>
    </section>
  );
}
