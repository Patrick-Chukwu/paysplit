"use client";

import { ChevronRightIcon } from "lucide-react";
import Link from "next/link";
import { QueryState } from "@/components/ui/query-state";
import { Skeleton } from "@/components/ui/skeleton";
import { useSplitRulesSummary } from "@/features/split-rules/hooks";
import { Amount } from "../balance-mask";
import { PartitionDonut } from "./partition-donut";

/** How the monthly salary is divided between wallets, beneficiaries and what remains. */
export function PartitionCard() {
  const summary = useSplitRulesSummary();
  return (
    <section aria-labelledby="partition-title" className="flex flex-col gap-4 rounded-2xl border border-border bg-off-white p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 id="partition-title" className="text-base text-foreground">
          Salary Partition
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
        {(data) => (
          <div className="flex flex-col gap-6 rounded-2xl bg-card p-4">
            <PartitionDonut
              baseline={data.baselineSalary ?? 0}
              toWallets={data.toWallets}
              toBeneficiaries={data.toBeneficiaries}
              remaining={data.remainder}
              remainingPercent={data.baselineSalary === null ? null : data.remainderPercent}
            />
            <ul className="grid grid-cols-2 gap-4">
              {(
                [
                  { label: "Wallets", amount: data.toWallets, href: "/destinations", bar: "bg-primary" },
                  { label: "Beneficiaries", amount: data.toBeneficiaries, href: "/destinations?tab=beneficiaries", bar: "bg-black" },
                ] as const
              ).map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    className="flex items-center gap-3 rounded-lg outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring"
                  >
                    <span aria-hidden="true" className={`h-10 w-1 shrink-0 rounded-full ${item.bar}`} />
                    <span className="flex flex-1 flex-col">
                      <span className="text-lg font-semibold text-foreground tabular-nums">
                        <Amount kobo={item.amount} />
                      </span>
                      <span className="text-xs text-gray-700">{item.label}</span>
                    </span>
                    <ChevronRightIcon aria-hidden="true" className="size-5 shrink-0" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </QueryState>
    </section>
  );
}
