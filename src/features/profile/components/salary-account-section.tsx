"use client";

import { toast } from "sonner";
import { CopyButton } from "@/components/ui/copy-button";
import { QueryState } from "@/components/ui/query-state";
import { Skeleton } from "@/components/ui/skeleton";
import { IncomeForm } from "@/features/setup/components/income-form";
import { SalaryAccountStatus } from "@/features/salary-account/components/salary-account-status";
import { salaryAccountState, type SalaryAccount } from "@/features/salary-account/schemas";
import { useProfile, useRefreshProfile } from "../hooks";
import { SettingsPanel } from "./settings-panel";

function AccountDetails({ account }: { account: SalaryAccount }) {
  if (salaryAccountState(account) !== "active" || !account.accountNumber) {
    return <SalaryAccountStatus account={account} />;
  }
  return (
    <dl className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <dt className="text-xs text-muted-foreground">Account number</dt>
        <dd className="flex flex-wrap items-center gap-2">
          <span className="text-3xl tracking-tight text-foreground tabular-nums">{account.accountNumber}</span>
          <CopyButton value={account.accountNumber} label="Copy account number" />
        </dd>
      </div>
      <div className="flex flex-col gap-1">
        <dt className="text-xs text-muted-foreground">Account name</dt>
        <dd className="text-sm text-foreground">{account.accountName}</dd>
      </div>
      {account.bankName ? (
        <div className="flex flex-col gap-1">
          <dt className="text-xs text-muted-foreground">Bank name</dt>
          <dd className="text-sm text-foreground">{account.bankName}</dd>
        </div>
      ) : null}
    </dl>
  );
}

/** Settings: the salary account's details and the salary income source (employer, amount, payday). */
export function SalaryAccountSection() {
  const profile = useProfile();
  const refresh = useRefreshProfile();

  return (
    <QueryState
      query={profile}
      loading={
        <div className="flex flex-col gap-4">
          <Skeleton className="h-44 rounded-2xl" />
          <Skeleton className="h-96 rounded-2xl" />
        </div>
      }
      errorMessage="We could not load your salary account."
    >
      {({ salaryAccount, income }) => (
        <div className="flex flex-col gap-4">
          <SettingsPanel id="account-details-title" title="Account details" description="Your employer pays your salary into this account.">
            <AccountDetails account={salaryAccount} />
          </SettingsPanel>
          <SettingsPanel id="income-source-title" title="Salary income source" description="We plan your splits around your payday.">
            <IncomeForm
              // Remounts with the saved values once a save has been refetched.
              key={income?.updatedAt ?? "none"}
              income={income}
              idPrefix="settings-income"
              submitLabel={income ? "Save salary details" : "Add salary details"}
              onSaved={async () => {
                await refresh();
                toast.success("Your salary details are saved.");
              }}
            />
          </SettingsPanel>
        </div>
      )}
    </QueryState>
  );
}
