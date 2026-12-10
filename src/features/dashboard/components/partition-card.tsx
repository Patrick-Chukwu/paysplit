"use client";

import { ChevronRightIcon } from "lucide-react";
import Link from "next/link";
import { QueryState } from "@/components/ui/query-state";
import { Skeleton } from "@/components/ui/skeleton";
import { useSplitRulesSummary } from "@/features/split-rules/hooks";
import { formatKobo } from "@/lib/money";
import { PartitionDonut } from "./partition-donut";

/** How the monthly salary is divided between wallets, beneficiaries and what remains. */
export function PartitionCard() {
  const summary = useSplitRulesSummary();
  return (
    <section aria-labelledby="partition-title" className="flex flex-col gap-4 rounded-2xl border border-border bg-off-white p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 id="partition-title" className="text-base text-foreground">
          Salary partition
        </h2>
        <Link href="/split-rules" className="flex items-center gap-1 rounded-sm text-sm text-primary outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring">
          See rules
          <ChevronRightIcon aria-hidden="true" className="size-4" />
        </Link>
      </div>
      <QueryState
        query={summary}
        loading={
          <div className="flex flex-col items-center gap-6">
            <Skeleton className="size-56 rounded-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        }
        errorMessage="We could not load your salary partition."
      >
        {(data) =>
          data.baselineSalary === null ? (
            <div className="flex flex-col items-center gap-3 py-8 text-center">
              <p className="text-sm text-foreground">Add your monthly salary to see how it is split.</p>
              <Link href="/onboarding" className="rounded-sm text-sm font-medium text-primary underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring">
                Add salary details
              </Link>
            </div>
          ) : (
            <div className="flex flex-col gap-6 rounded-2xl bg-card p-4">
              <PartitionDonut
                baseline={data.baselineSalary}
                toWallets={data.toWallets}
                toBeneficiaries={data.toBeneficiaries}
                remaining={data.remainder}
                remainingPercent={data.remainderPercent}
              />
              <dl className="grid grid-cols-2 gap-4">
                <div className="border-l-4 border-primary pl-3">
                  <dt className="text-xs text-muted-foreground">Wallets</dt>
                  <dd className="text-lg font-semibold text-foreground tabular-nums">{formatKobo(data.toWallets)}</dd>
                </div>
                <div className="border-l-4 border-black pl-3">
                  <dt className="text-xs text-muted-foreground">Beneficiaries</dt>
                  <dd className="text-lg font-semibold text-foreground tabular-nums">{formatKobo(data.toBeneficiaries)}</dd>
                </div>
              </dl>
            </div>
          )
        }
      </QueryState>
    </section>
  );
}
