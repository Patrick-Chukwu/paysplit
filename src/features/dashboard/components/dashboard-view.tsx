"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { VerificationBanner } from "@/features/kyc/components/verification-banner";
import { SetupChecklistModal } from "@/features/setup/components/setup-checklist-modal";
import { useVerificationState } from "@/features/kyc/hooks";
import { cashFlowDates, parseCashFlowRange } from "../salary-period";
import { CashFlowCard } from "./cash-flow-card";
import { DashboardHero } from "./dashboard-hero";
import { PartitionCard } from "./partition-card";
import { SalaryAccountCard } from "./salary-account-card";
import { SetupProgressCard } from "./setup-progress-card";
import { NextSplitRunCard, SplitAllocationCard, WalletsTotalCard } from "./summary-cards";
import { WalletsCard } from "./wallets-card";

/**
 * The dashboard. Every card runs its own query with its own loading, empty
 * and error states, so one failing endpoint leaves the rest of the page usable.
 * ?setup=1 opens the setup checklist over it.
 */
export function DashboardView() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const range = parseCashFlowRange(searchParams.get("cashflow"));
  const dates = cashFlowDates(range, new Date());
  const verification = useVerificationState();

  function closeSetup() {
    const params = new URLSearchParams(searchParams);
    params.delete("setup");
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  return (
    <div className="flex flex-col gap-6">
      <DashboardHero />
      {verification && verification !== "approved" ? <VerificationBanner state={verification} /> : null}
      <SetupProgressCard />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_repeat(3,minmax(0,1fr))]">
        <SalaryAccountCard cashFlowRange={dates} />
        <SplitAllocationCard />
        <WalletsTotalCard />
        <NextSplitRunCard />
      </div>
      {/* On desktop the frames group the chart, partition and wallets in one outlined panel, with wallets under the partition. */}
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] md:rounded-3xl md:border md:border-border md:bg-card md:p-4">
        <CashFlowCard range={range} dates={dates} />
        <div className="flex flex-col gap-4">
          <PartitionCard />
          <WalletsCard />
        </div>
      </div>
      <SetupChecklistModal open={searchParams.get("setup") === "1"} onClose={closeSetup} />
    </div>
  );
}
