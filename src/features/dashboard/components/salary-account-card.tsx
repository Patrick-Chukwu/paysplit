"use client";

import { EyeIcon, EyeOffIcon } from "lucide-react";
import Link from "next/link";
import { QueryState } from "@/components/ui/query-state";
import { Skeleton } from "@/components/ui/skeleton";
import { SalaryAccountStatus } from "@/features/salary-account/components/salary-account-status";
import { useSalaryAccount } from "@/features/salary-account/hooks";
import { salaryAccountState } from "@/features/salary-account/schemas";
import { Amount, useBalanceMask } from "../balance-mask";

const linkClass = "rounded-sm text-primary underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring";

/** Shows or hides every amount on the dashboard, and says which it will do. */
function MaskToggle() {
  const { hidden, setHidden } = useBalanceMask();
  return (
    <button
      type="button"
      onClick={() => setHidden(!hidden)}
      aria-pressed={hidden}
      aria-label="Hide amounts"
      className="flex size-10 items-center justify-center rounded-lg text-foreground outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring"
    >
      {hidden ? <EyeOffIcon aria-hidden="true" className="size-6" /> : <EyeIcon aria-hidden="true" className="size-6" />}
    </button>
  );
}

/** The salary account balance with its masked number and owner, as in the design's left-hand figure. */
export function SalaryAccountCard() {
  const account = useSalaryAccount();
  return (
    <section aria-labelledby="salary-account-title" className="flex flex-col justify-center gap-3 py-2">
      <h2 id="salary-account-title" className="text-base text-foreground">
        Salary Account Balance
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
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-3">
              <p className="text-5xl font-semibold tracking-tight text-foreground tabular-nums">
                <Amount kobo={data.balance} />
              </p>
              <MaskToggle />
            </div>
            {salaryAccountState(data) === "active" ? (
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-gray-700">
                <span>
                  {data.maskedAccountNumber ? (
                    <>
                      <span aria-hidden="true" className="tabular-nums">
                        {data.maskedAccountNumber}
                      </span>
                      <span className="sr-only">Account number ending {data.maskedAccountNumber.replace(/\D/g, "")}</span>{" "}
                    </>
                  ) : null}
                  {data.accountName}
                </span>
                <Link href="/settings/salary-account" className={linkClass}>
                  View Account Details
                </Link>
              </p>
            ) : (
              <SalaryAccountStatus account={data} />
            )}
          </div>
        )}
      </QueryState>
    </section>
  );
}
