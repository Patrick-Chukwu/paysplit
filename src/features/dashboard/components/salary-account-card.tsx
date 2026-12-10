"use client";

import { EyeIcon, EyeOffIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { CopyButton } from "@/components/ui/copy-button";
import { QueryState } from "@/components/ui/query-state";
import { Skeleton } from "@/components/ui/skeleton";
import { useCashFlow, useDashboardSummary } from "@/features/dashboard/hooks";
import { SalaryAccountStatus } from "@/features/salary-account/components/salary-account-status";
import { useSalaryAccount } from "@/features/salary-account/hooks";
import { salaryAccountState, type SalaryAccount } from "@/features/salary-account/schemas";
import { formatCalendarDate } from "@/lib/dates";
import { formatKobo } from "@/lib/money";
import { salaryReceipt } from "../salary-period";

const linkClass = "rounded-sm text-primary underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring";

function AccountStatus({ account }: { account: SalaryAccount }) {
  if (salaryAccountState(account) !== "active") {
    return <SalaryAccountStatus account={account} />;
  }
  return account.accountNumber ? (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-foreground">
      <span>
        <span className="sr-only">Account number </span>
        <span className="font-medium tabular-nums">{account.accountNumber}</span>
        {account.bankName ? <span className="text-muted-foreground"> · {account.bankName}</span> : null}
      </span>
      <CopyButton value={account.accountNumber} label="Copy account number" />
      <span className="w-full text-muted-foreground">{account.accountName}</span>
    </div>
  ) : null;
}

/** This month's salary: received, or expected on the next payday, with each its own message. */
function SalaryReceiptLine({ range }: { range: { from: string; to: string } }) {
  const summary = useDashboardSummary();
  const cashFlow = useCashFlow(range);
  if (summary.isPending || cashFlow.isPending) {
    return <Skeleton className="h-5 w-56" />;
  }
  if (!summary.data || !cashFlow.data) {
    return <p className="text-sm text-muted-foreground">This month&apos;s salary status is unavailable right now.</p>;
  }
  const receipt = salaryReceipt(summary.data.income, cashFlow.data, new Date());
  switch (receipt.kind) {
    case "received":
      return (
        <p className="text-sm text-foreground">
          Received this month: <span className="font-medium tabular-nums">{formatKobo(receipt.amount)}</span>
        </p>
      );
    case "expected":
      return (
        <p className="text-sm text-foreground">
          Not received yet this month. Expected on <span className="font-medium">{formatCalendarDate(receipt.expectedOn)}</span>.
        </p>
      );
    case "no_income":
      return (
        <p className="text-sm text-foreground">
          Add your salary details to see when it&apos;s expected.{" "}
          <Link href="/onboarding" className={linkClass}>
            Add salary details
          </Link>
        </p>
      );
  }
}

/** The salary account balance with its account details, as in the design's left-hand figure. */
export function SalaryAccountCard({ cashFlowRange }: { cashFlowRange: { from: string; to: string } }) {
  const account = useSalaryAccount();
  const [hidden, setHidden] = useState(false);
  return (
    <section aria-labelledby="salary-account-title" className="flex flex-col gap-3 py-2">
      <h2 id="salary-account-title" className="text-base text-foreground">
        Salary account balance
      </h2>
      <QueryState
        query={account}
        loading={
          <div className="flex flex-col gap-3">
            <Skeleton className="h-12 w-60" />
            <Skeleton className="h-5 w-72" />
          </div>
        }
        errorMessage="We could not load your salary account."
      >
        {(data) => (
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <p className="text-5xl font-semibold tracking-tight text-foreground tabular-nums">
                {hidden ? (
                  <>
                    <span aria-hidden="true">₦••••••</span>
                    <span className="sr-only">Balance hidden</span>
                  </>
                ) : (
                  formatKobo(data.balance)
                )}
              </p>
              <button
                type="button"
                onClick={() => setHidden((value) => !value)}
                aria-pressed={hidden}
                aria-label="Hide balance"
                className="flex size-10 items-center justify-center rounded-lg text-foreground outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring"
              >
                {hidden ? <EyeOffIcon aria-hidden="true" className="size-6" /> : <EyeIcon aria-hidden="true" className="size-6" />}
              </button>
            </div>
            <AccountStatus account={data} />
            <SalaryReceiptLine range={cashFlowRange} />
          </div>
        )}
      </QueryState>
    </section>
  );
}
