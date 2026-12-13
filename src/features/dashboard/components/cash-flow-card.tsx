"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { QueryState } from "@/components/ui/query-state";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Amount } from "../balance-mask";
import { useCashFlow } from "../hooks";
import { CASH_FLOW_RANGES, type CashFlowRange } from "../salary-period";
import { CashFlowChart } from "./cash-flow-chart";

const TITLE = "Salary Allocation & Split Cash Flow";

/** The cash-flow chart with its range picker. The range lives in the URL so it survives reloads and sharing. */
export function CashFlowCard({ range, dates }: { range: CashFlowRange; dates: { from: string; to: string } }) {
  const cashFlow = useCashFlow(dates);
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function changeRange(value: string) {
    const params = new URLSearchParams(searchParams);
    params.set("cashflow", value);
    router.replace(`${pathname}?${params}`, { scroll: false });
  }

  return (
    <section aria-labelledby="cash-flow-title" className="flex flex-col gap-4 rounded-2xl bg-card p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h2 id="cash-flow-title" className="text-base text-foreground">
            Salary Allocation &amp; Split Cash Flow
          </h2>
          {cashFlow.data ? (
            <p className="flex flex-wrap items-baseline gap-2">
              <span className="text-3xl font-semibold tracking-tight text-foreground tabular-nums">
                <Amount kobo={cashFlow.data.monthOverMonth.current} />
              </span>
              {cashFlow.data.monthOverMonth.changePercent !== null ? (
                <span className="text-xs text-gray-700">
                  <span className={cashFlow.data.monthOverMonth.changePercent < 0 ? "font-medium text-destructive" : "font-medium text-green-700"}>
                    {cashFlow.data.monthOverMonth.changePercent > 0 ? "+" : ""}
                    {cashFlow.data.monthOverMonth.changePercent}%
                  </span>{" "}
                  from last month
                </span>
              ) : null}
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <ul aria-label="Legend" className="flex gap-4 text-sm text-foreground">
            <li className="flex items-center gap-2">
              <span aria-hidden="true" className="size-2.5 rounded-full bg-primary" />
              Wallets<span className="sr-only">, above the line</span>
            </li>
            <li className="flex items-center gap-2">
              <span aria-hidden="true" className="size-2.5 rounded-full bg-black" />
              Beneficiaries<span className="sr-only">, below the line</span>
            </li>
          </ul>
          <label htmlFor="cash-flow-range" className="sr-only">
            Date range
          </label>
          <Select value={range} onValueChange={changeRange}>
            <SelectTrigger id="cash-flow-range" size="md" className="rounded-xl bg-card px-4">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CASH_FLOW_RANGES.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <QueryState query={cashFlow} loading={<Skeleton className="h-64 w-full" />} errorMessage="We could not load your cash flow.">
        {(data) => (
          <div className="relative">
            <CashFlowChart buckets={data.buckets} title={TITLE} />
            {data.totals.toWallets === 0 && data.totals.toBeneficiaries === 0 ? (
              <p className="absolute inset-x-0 top-1/3 text-center text-sm text-muted-foreground">No splits in this period yet.</p>
            ) : null}
          </div>
        )}
      </QueryState>
    </section>
  );
}
